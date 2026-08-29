export interface Room {
  id: string
  name: string
  capacity: number
  type: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  email?: string
}

export interface Booking {
  id: string
  roomId: string
  customerId: string
  date: string
  startTime: string
  endTime: string
  guestCount: number
  status: 'pending' | 'dining' | 'completed' | 'cancelled'
  notes?: string
  createdAt: string
  room: Room
  customer: Customer
}

export interface Stats {
  totalRooms: number
  totalBookings: number
  totalCustomers: number
  todayBookings: number
}
