import { useState, useEffect } from 'react'
import { Calendar as CalendarIcon, Users, BookOpen, FolderOpen, TrendingUp, Plus, UserCheck, ScrollText, Edit, XCircle, CheckCircle, RefreshCw } from 'lucide-react'
import api from '../services/api'
import BookingModal from '../components/BookingModal'
import InvitationPreview from '../components/InvitationPreview'
import toast from 'react-hot-toast'
import { Stats, Booking } from '../types'

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalRooms: 0,
    totalBookings: 0,
    totalCustomers: 0,
    todayBookings: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false)
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'rebook'>('create')

  useEffect(() => {
    fetchStats()
  }, [])

  const statCards = [
    { name: '总包间数', value: stats.totalRooms, icon: FolderOpen, gradient: 'from-ocean-600 to-ocean-500', light: 'bg-ocean-50' },
    { name: '总预定数', value: stats.totalBookings, icon: BookOpen, gradient: 'from-ocean-500 to-ocean-400', light: 'bg-ocean-50' },
    { name: '客户总数', value: stats.totalCustomers, icon: Users, gradient: 'from-ocean-700 to-ocean-600', light: 'bg-ocean-50' },
    { name: '今日预定', value: stats.todayBookings, icon: CalendarIcon, gradient: 'from-teal-500 to-teal-600', light: 'bg-teal-50' },
  ]

  const next7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return d
  })

  const upcomingBookings = bookings
    .filter((booking) => {
      const bookingDate = new Date(booking.date)
      return next7Days.some((d) => d.toDateString() === bookingDate.toDateString())
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.startTime.localeCompare(b.startTime))

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      dining: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
      completed: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    }
    const labels = { pending: '待到客', dining: '用餐中', completed: '已完成', cancelled: '已取消' }
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status as keyof typeof styles] || 'bg-gray-200 text-gray-800'}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    )
  }

  const handleSendInvitation = (booking: Booking) => {
    setPreviewBooking(booking)
  }

  const handleEdit = (booking: Booking) => {
    setEditingBooking(booking)
    setModalMode('edit')
    setIsBookingModalOpen(true)
  }

  const handleRebook = (booking: Booking) => {
    setEditingBooking(booking)
    setModalMode('rebook')
    setIsBookingModalOpen(true)
  }

  const handleCancel = async (id: string) => {
    if (!confirm('确定要取消这个预定吗？')) return
    try {
      await api.post(`/bookings/${id}/cancel`)
      toast.success('预定已取消')
      fetchStats()
    } catch (error) {
      toast.error('操作失败')
    }
  }

  const handleCheckin = async (id: string) => {
    try {
      await api.post(`/bookings/${id}/checkin`)
      toast.success('已确认到客')
      fetchStats()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '确认到客失败')
    }
  }

  const handleComplete = async (id: string) => {
    try {
      await api.post(`/bookings/${id}/complete`)
      toast.success('用餐已结束')
      fetchStats()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '结束用餐失败')
    }
  }

  const fetchStats = async () => {
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        api.get('/stats'),
        api.get('/bookings'),
      ])
      setStats(statsRes.data)
      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : (bookingsRes.data?.data || []))
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const groupedBookings = next7Days.map((date) => {
    const dayBookings = upcomingBookings.filter(
      (booking) => new Date(booking.date).toDateString() === date.toDateString()
    )
    return { date, bookings: dayBookings }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center bg-white min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ocean-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold gradient-text mb-1">总览看板</h1>
          <p className="text-sm lg:text-base text-gray-600">欢迎使用韩姐海鲜餐饮管理平台</p>
        </div>
        <button onClick={() => setIsBookingModalOpen(true)} className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6">
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          添加预定
        </button>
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

      <div className="glass-card-light p-4 lg:p-6">
        <h2 className="text-base lg:text-lg font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center">
          <div className="w-2 h-5 lg:h-6 bg-gradient-to-b from-teal-500 to-ocean-600 rounded-full mr-2 lg:mr-3"></div>
          未来7天预定
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
          {groupedBookings.map(({ date, bookings: dayBookings }) => (
            <div key={date.toISOString()} className="rounded-xl border border-gray-100 bg-white/60 p-3 lg:p-4 shadow-sm">
              <div className="text-sm font-semibold text-gray-900 mb-2">
                {date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
              </div>
              {dayBookings.length === 0 ? (
                <p className="text-xs lg:text-sm text-gray-500">暂无预定</p>
              ) : (
                <div className="space-y-2">
                  {dayBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="rounded-lg bg-gray-50 p-2.5 lg:p-3"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm lg:text-base font-bold text-gray-900">{booking.room.name}</span>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(booking.status)}
                          <button
                            onClick={() => handleSendInvitation(booking)}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-ocean-100 text-ocean-600 hover:bg-ocean-200 transition-colors"
                            title="邀请函"
                          >
                            <ScrollText className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 mb-0.5">客户：{booking.customer.name}　手机：{booking.customer.phone}</p>
                      <p className="text-xs text-gray-600 mb-0.5">
                        时间：{booking.startTime} - {booking.endTime}
                      </p>
                      {booking.notes && <p className="text-xs text-gray-500 mb-1">备注：{booking.notes}</p>}
                      <div className="flex items-center gap-2 mt-2 justify-end">
                        {booking.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleCheckin(booking.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap"
                              title="到客"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              到客
                            </button>
                            <button
                              onClick={() => handleEdit(booking)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors whitespace-nowrap"
                              title="编辑"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              编辑
                            </button>
                            <button
                              onClick={() => handleCancel(booking.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors whitespace-nowrap"
                              title="取消"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              取消
                            </button>
                          </>
                        )}
                        {booking.status === 'dining' && (
                          <button
                            onClick={() => handleComplete(booking.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap"
                            title="用餐结束"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            用餐结束
                          </button>
                        )}
                        {booking.status === 'cancelled' && (
                          <button
                            onClick={() => handleRebook(booking)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap"
                            title="重新预定"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            重新预定
                          </button>
                        )}
                        {(booking.status === 'completed' || booking.status === 'cancelled') && (
                          <span className="text-gray-400 text-xs">--</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => {
          setIsBookingModalOpen(false)
          setModalMode('create')
          setEditingBooking(null)
        }}
        onSuccess={() => {
          setIsBookingModalOpen(false)
          fetchStats()
        }}
        booking={editingBooking}
        mode={modalMode}
      />

      <InvitationPreview
        isOpen={!!previewBooking}
        onClose={() => setPreviewBooking(null)}
        booking={previewBooking}
      />
    </div>
  )
}
