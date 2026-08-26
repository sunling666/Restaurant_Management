import { useState, useEffect } from 'react'
import { Calendar as CalendarIcon, Users, BookOpen, FolderOpen, TrendingUp } from 'lucide-react'
import Calendar from 'react-calendar'
import 'react-calendar/dist/Calendar.css'
import api from '../services/api'

interface Stats {
  totalRooms: number
  totalBookings: number
  totalCustomers: number
  todayBookings: number
}

interface Booking {
  id: string
  date: string
  startTime: string
  endTime: string
  status: string
  room: { name: string }
  customer: { name: string }
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalRooms: 0,
    totalBookings: 0,
    totalCustomers: 0,
    todayBookings: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedBookings, setSelectedBookings] = useState<Booking[]>([])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsRes, bookingsRes] = await Promise.all([
          api.get('/stats'),
          api.get('/bookings'),
        ])
        setStats(statsRes.data)
        setBookings(bookingsRes.data)
      } catch (error) {
        console.error('Failed to fetch data:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchStats()
  }, [])

  useEffect(() => {
    const filtered = bookings.filter(
      (booking) => new Date(booking.date).toDateString() === selectedDate.toDateString()
    )
    setSelectedBookings(filtered)
  }, [selectedDate, bookings])

  const statCards = [
    { name: '总包间数', value: stats.totalRooms, icon: FolderOpen, gradient: 'from-ocean-600 to-ocean-500', light: 'bg-ocean-50' },
    { name: '总预定数', value: stats.totalBookings, icon: BookOpen, gradient: 'from-ocean-500 to-ocean-400', light: 'bg-ocean-50' },
    { name: '客户总数', value: stats.totalCustomers, icon: Users, gradient: 'from-ocean-700 to-ocean-600', light: 'bg-ocean-50' },
    { name: '今日预定', value: stats.todayBookings, icon: CalendarIcon, gradient: 'from-teal-500 to-teal-600', light: 'bg-teal-50' },
  ]

  const getStatusBadge = (status: string) => {
    const styles = {
      confirmed: 'bg-gradient-to-r from-ocean-400 to-teal-500 text-white',
      pending: 'bg-gradient-to-r from-teal-400 to-teal-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-400 to-rose-500 text-white',
    }
    const labels = { confirmed: '已确认', pending: '待确认', cancelled: '已取消' }
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    )
  }

  const tileContent = ({ date, view }: { date: Date; view: string }) => {
    if (view === 'month') {
      const hasBooking = bookings.some(
        (booking) => new Date(booking.date).toDateString() === date.toDateString()
      )
      return hasBooking ? (
        <div className="w-2 h-2 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full mx-auto mt-1"></div>
      ) : null
    }
    return null
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ocean-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text mb-1">总览看板</h1>
        <p className="text-sm lg:text-base text-gray-600">欢迎使用韩姐海鲜餐饮管理平台</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6 mb-6 lg:mb-8">
        {statCards.map((card) => (
          <div
            key={card.name}
            className="glass-card-light p-3 lg:p-6 hover:shadow-xl transition-all duration-300 hover:scale-105"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs lg:text-sm font-medium text-gray-600 mb-1">{card.name}</p>
                <p className="text-xl lg:text-3xl font-bold text-gray-900">{card.value}</p>
              </div>
              <div className={`p-2 lg:p-4 rounded-xl bg-gradient-to-br ${card.gradient} text-white shadow-lg`}>
                <card.icon className="w-4 h-4 lg:w-6 lg:h-6" />
              </div>
            </div>
            <div className="mt-2 lg:mt-4 flex items-center text-xs lg:text-sm text-gray-600">
              <TrendingUp className="w-3 h-3 lg:w-4 lg:h-4 mr-1 text-ocean-500" />
              <span>实时数据</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 mb-6 lg:mb-8">
        <div className="glass-card-light p-4 lg:p-6">
          <h2 className="text-base lg:text-lg font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center">
            <div className="w-2 h-5 lg:h-6 bg-gradient-to-b from-teal-400 to-teal-600 rounded-full mr-2 lg:mr-3"></div>
            快速操作
          </h2>
          <div className="space-y-2 lg:space-y-3">
            <button className="w-full btn-primary text-left flex items-center justify-center lg:justify-start text-sm lg:text-base py-2.5 lg:py-3">
              <BookOpen className="w-4 h-4 lg:w-5 lg:h-5 mr-2 lg:mr-3" />
              创建新预定
            </button>
            <button className="w-full btn-secondary text-left flex items-center justify-center lg:justify-start text-sm lg:text-base py-2.5 lg:py-3">
              <Users className="w-4 h-4 lg:w-5 lg:h-5 mr-2 lg:mr-3" />
              添加新客户
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        <div className="glass-card-light p-4 lg:p-6">
          <h2 className="text-base lg:text-lg font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center">
            <div className="w-2 h-5 lg:h-6 bg-gradient-to-b from-teal-500 to-ocean-600 rounded-full mr-2 lg:mr-3"></div>
            预定日历
          </h2>
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            tileContent={tileContent}
            className="w-full text-sm lg:text-base"
          />
        </div>

        <div className="glass-card-light p-4 lg:p-6">
          <h2 className="text-base lg:text-lg font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center">
            <div className="w-2 h-5 lg:h-6 bg-gradient-to-b from-teal-500 to-teal-600 rounded-full mr-2 lg:mr-3"></div>
            <span className="truncate">{selectedDate.toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}</span>
          </h2>

          {selectedBookings.length === 0 ? (
            <p className="text-gray-500 text-center py-6 lg:py-8 text-sm lg:text-base">当天没有预定</p>
          ) : (
            <div className="space-y-3 lg:space-y-4">
              {selectedBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="glass-card-light p-3 lg:p-4 hover:shadow-lg transition-all"
                >
                  <div className="flex justify-between items-start mb-1 lg:mb-2">
                    <h3 className="font-semibold text-gray-900 text-sm lg:text-base">{booking.room.name}</h3>
                    {getStatusBadge(booking.status)}
                  </div>
                  <p className="text-xs lg:text-sm text-gray-600 mb-0.5 lg:mb-1">客户：{booking.customer.name}</p>
                  <p className="text-xs lg:text-sm text-gray-600">
                    时间：{booking.startTime} - {booking.endTime}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}