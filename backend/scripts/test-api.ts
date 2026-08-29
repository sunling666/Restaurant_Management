async function main() {
  try {
    const loginRes = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: '1221',
      }),
    })
    const loginData = await loginRes.json()
    console.log('Login success:', loginData.token ? 'yes' : 'no')
    const token = loginData.token

    const roomsRes = await fetch('http://localhost:3001/api/rooms', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    const roomsData = await roomsRes.json()
    console.log('Rooms count:', roomsData.length)
    console.log('Rooms:', JSON.stringify(roomsData, null, 2))
  } catch (error: any) {
    console.error('Error:', error.message)
  }
}

main()
