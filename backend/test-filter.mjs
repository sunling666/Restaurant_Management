import jwt from 'jsonwebtoken'

const JWT_SECRET = 'your-super-secret-jwt-key-change-this-in-production'

function authHeader() {
  const payload = { userId: 'user-1', username: 'tester', role: 'staff' }
  return `Bearer ${jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' })}`
}

async function testFilters() {
  const baseUrl = 'http://localhost:3001/api/bookings'
  const headers = { Authorization: authHeader() }

  // Test 1: Get all bookings (no filters)
  console.log('Test 1: Get all bookings')
  let res = await fetch(`${baseUrl}`, { headers })
  let data = await res.json()
  console.log(`  Status: ${res.status}, Count: ${data.length}`)

  // Test 2: Filter by room
  if (data.length > 0) {
    const roomId = data[0].roomId
    console.log(`\nTest 2: Filter by roomId=${roomId}`)
    res = await fetch(`${baseUrl}?roomId=${roomId}`, { headers })
    data = await res.json()
    console.log(`  Status: ${res.status}, Count: ${data.length}`)
  }

  // Test 3: Filter by date
  if (data.length > 0) {
    const date = data[0].date
    console.log(`\nTest 3: Filter by date=${date}`)
    res = await fetch(`${baseUrl}?date=${date}`, { headers })
    data = await res.json()
    console.log(`  Status: ${res.status}, Count: ${data.length}`)
  }

  // Test 4: Filter by status
  console.log(`\nTest 4: Filter by status=pending`)
  res = await fetch(`${baseUrl}?status=pending`, { headers })
  data = await res.json()
  console.log(`  Status: ${res.status}, Count: ${data.length}`)

  // Test 5: Search filter
  if (data.length > 0) {
    const name = data[0].customer.name
    console.log(`\nTest 5: Search by customer name=${name}`)
    res = await fetch(`${baseUrl}?search=${encodeURIComponent(name)}`, { headers })
    data = await res.json()
    console.log(`  Status: ${res.status}, Count: ${data.length}`)
  }

  // Test 6: Combined filters
  console.log(`\nTest 6: Combined filters`)
  res = await fetch(`${baseUrl}?roomId=777&status=pending`, { headers })
  data = await res.json()
  console.log(`  Status: ${res.status}, Count: ${data.length}`)
}

testFilters().catch(console.error)
