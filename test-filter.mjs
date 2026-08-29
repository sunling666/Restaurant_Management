import http from 'http'

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/bookings?roomId=1&status=pending',
  method: 'GET',
  headers: {
    'Authorization': 'Bearer test-token',
  },
}

const req = http.request(options, (res) => {
  let data = ''
  res.on('data', (chunk) => {
    data += chunk
  })
  res.on('end', () => {
    console.log('Status:', res.statusCode)
    console.log('Body:', data.slice(0, 500))
  })
})

req.on('error', (error) => {
  console.error('Error:', error.message)
})

req.end()
