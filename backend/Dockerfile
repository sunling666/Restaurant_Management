# 后端：Node 20 + Prisma，生产模式启动 dist/index.js
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl bash
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

# 安装依赖（含 devDependencies 的 tsc/prisma）
COPY package*.json ./
RUN npm ci || npm install

# 拷贝源代码 + Prisma schema
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# 生成 Prisma Client + 编译 TS
RUN npx prisma generate
RUN npm run build

EXPOSE 3001
# 生产运行：先 db push（保证 SQLite schema 最新），再启动 node dist/index.js
CMD ["sh", "-c", "npx prisma db push && node dist/index.js"]
