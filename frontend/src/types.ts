export interface User { id: string; username: string; name: string; role: string }

export interface Room {
  id: string
  name: string
  type: 'small' | 'medium' | 'large'
  capacity: number
  description?: string | null
  isAvailable: boolean
  createdAt?: string
  updatedAt?: string
}

export interface Customer {
  id: string
  name: string
  email?: string | null
  phone: string
  notes?: string | null
  createdAt?: string
  updatedAt?: string
  bookingCount?: number
}

export type BookingStatus = 'pending' | 'dining' | 'completed' | 'cancelled'

export interface Booking {
  id: string
  roomId: string
  customerId: string
  date: string
  startTime: string
  endTime: string
  guestCount: number
  status: BookingStatus
  notes?: string | null
  createdAt: string
  updatedAt: string
  room: Room
  customer: Customer
}

export interface Stats {
  totalRooms: number
  totalBookings: number
  totalCustomers: number
  todayBookings: number
}
