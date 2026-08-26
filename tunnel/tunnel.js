const https = require('https');
const http = require('http');
const net = require('net');
const { HttpsProxyAgent } = require('https-proxy-agent');

const PROXY_HOST = '127.0.0.1';
const PROXY_PORT = 18080;
const PROXY_URL = `http://${PROXY_HOST}:${PROXY_PORT}`;
const LOCAL_PORT = 5173;
const LOCAL_HOST = 'localhost';

const httpsAgent = new HttpsProxyAgent(PROXY_URL);

// 步骤1：通过代理获取隧道信息
function getTunnelInfo() {
  return new Promise((resolve, reject) => {
    const req = https.get('https://localtunnel.me/?new', { agent: httpsAgent }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const info = JSON.parse(data);
          resolve(info);
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(20000, () => req.destroy(new Error('获取隧道信息超时')));
  });
}

// 步骤2：通过 HTTP CONNECT 代理建立到目标服务器的 TCP 隧道
function connectViaProxy(targetHost, targetPort) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: PROXY_HOST,
      port: PROXY_PORT,
      method: 'CONNECT',
      path: `${targetHost}:${targetPort}`,
    });

    req.on('connect', (res, socket) => {
      if (res.statusCode === 200) {
        resolve(socket);
      } else {
        reject(new Error(`CONNECT 失败: ${res.statusCode}`));
      }
    });

    req.on('error', reject);
    req.setTimeout(20000, () => req.destroy(new Error('CONNECT 超时')));
    req.end();
  });
}

// 步骤3：建立隧道连接并 pipe 到本地服务
function establishTunnel(info, index) {
  const remoteHost = info.ip || 'localtunnel.me';
  const remotePort = info.port;

  return connectViaProxy(remoteHost, remotePort).then((remoteSocket) => {
    console.log(`[隧道${index}] 已连接到 ${remoteHost}:${remotePort} via proxy`);

    const local = net.connect({ host: LOCAL_HOST, port: LOCAL_PORT });

    local.on('connect', () => {
      console.log(`[隧道${index}] 已连接到本地 ${LOCAL_HOST}:${LOCAL_PORT}`);
      remoteSocket.pipe(local);
      local.pipe(remoteSocket);
    });

    local.on('error', (err) => {
      console.error(`[隧道${index}] 本地错误: ${err.message}`);
      remoteSocket.destroy();
    });

    remoteSocket.on('error', (err) => {
      console.error(`[隧道${index}] 远程错误: ${err.message}`);
      local.destroy();
    });

    remoteSocket.on('close', () => {
      console.log(`[隧道${index}] 远程连接关闭，3秒后重连...`);
      local.destroy();
      setTimeout(() => establishTunnel(info, index), 3000);
    });

    local.on('close', () => {
      remoteSocket.destroy();
    });
  }).catch((err) => {
    console.error(`[隧道${index}] 建立失败: ${err.message}，3秒后重连...`);
    setTimeout(() => establishTunnel(info, index), 3000);
  });
}

async function main() {
  try {
    const info = await getTunnelInfo();
    const tunnelUrl = info.url;
    console.log('\n========================================');
    console.log('  隧道已创建！');
    console.log(`  访问地址: ${tunnelUrl}`);
    console.log('  隧道信息: host=' + (info.ip || 'localtunnel.me') + ' port=' + info.port + ' max_conn=' + (info.max_conn_count || 1));
    console.log('========================================\n');

    const maxConn = info.max_conn_count || 1;
    for (let i = 0; i < maxConn; i++) {
      establishTunnel(info, i);
    }

    // 保持进程运行
    setInterval(() => {}, 60000);
  } catch (err) {
    console.error('错误:', err.message);
    process.exit(1);
  }
}

main();
