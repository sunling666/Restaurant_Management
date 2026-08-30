import { useState, useEffect, useMemo } from 'react'
import { Calendar as CalendarIcon, Users, BookOpen, FolderOpen, TrendingUp, Plus, UserCheck, Edit, XCircle, CheckCircle, RefreshCw, LayoutGrid, ListOrdered, DoorOpen } from 'lucide-react'
import api from '../services/api'
import BookingModal from '../components/BookingModal'
import InvitationPreview from '../components/InvitationPreview'
import toast from 'react-hot-toast'
import { Stats, Booking, Room } from '../types'

type ViewMode = 'date' | 'room'

function InvitationIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 4h4v4" />
      <path d="M19 4 15 8" />
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 12h18" />
      <path d="M12 9.5c-1 0-2 1-2 2.5S11 14.5 12 14.5" />
      <path d="M12 9.5c1 0 2 1 2 2.5S13 14.5 12 14.5" />
      <path d="M9 12c0-1 .8-2 2-2-1 0-2-1-2-2 0 1.2-.8 2-2 2s1 1 2 2c0-1 1-2 2-2" />
      <path d="M15 12c0-1-.8-2-2-2 1 0 2-1 2-2 0 1.2.8 2 2 2s-1 1-2 2c0-1-1-2-2-2" />
    </svg>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ totalRooms: 0, totalBookings: 0, totalCustomers: 0, todayBookings: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false)
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'rebook'>('create')
  const [viewMode, setViewMode] = useState<ViewMode>('date')

  useEffect(() => { fetchStats() }, [])

  const statCards = [
    { name: '总包间数', value: stats.totalRooms, icon: FolderOpen, gradient: 'from-ocean-600 to-ocean-500', light: 'bg-ocean-50' },
    { name: '总预订数', value: stats.totalBookings, icon: BookOpen, gradient: 'from-ocean-500 to-ocean-400', light: 'bg-ocean-50' },
    { name: '客户总数', value: stats.totalCustomers, icon: Users, gradient: 'from-ocean-700 to-ocean-600', light: 'bg-ocean-50' },
    { name: '今日预订', value: stats.todayBookings, icon: CalendarIcon, gradient: 'from-teal-500 to-teal-600', light: 'bg-teal-50' },
  ]

  const next7Days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d })
  const upcomingBookings = bookings
    .filter((booking) => {
      const bookingDate = new Date(booking.date)
      return next7Days.some((d) => d.toDateString() === bookingDate.toDateString())
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.startTime.localeCompare(b.startTime))

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      dining: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
      completed: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    }
    const labels: Record<string, string> = { pending: '待到客', dining: '用餐中', completed: '已完成', cancelled: '已取消' }
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status] || 'bg-gray-200 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    )
  }

  const handleSendInvitation = (booking: Booking) => setPreviewBooking(booking)
  const handleEdit = (booking: Booking) => { setEditingBooking(booking); setModalMode('edit'); setIsBookingModalOpen(true) }
  const handleRebook = (booking: Booking) => { setEditingBooking(booking); setModalMode('rebook'); setIsBookingModalOpen(true) }

  const handleCancel = async (id: string) => {
    if (!confirm('确定要取消这个预订吗？')) return
    try { await api.post(`/bookings/${id}/cancel`); toast.success('预订已取消'); fetchStats() }
    catch { toast.error('操作失败') }
  }
  const handleCheckin = async (id: string) => {
    try { await api.post(`/bookings/${id}/checkin`); toast.success('已确认到客'); fetchStats() }
    catch (error: any) { toast.error(error.response?.data?.message || '确认到客失败') }
  }
  const handleComplete = async (id: string) => {
    try { await api.post(`/bookings/${id}/complete`); toast.success('用餐已结束'); fetchStats() }
    catch (error: any) { toast.error(error.response?.data?.message || '结束用餐失败') }
  }

  const fetchStats = async () => {
    try {
      const [statsRes, bookingsRes, roomsRes] = await Promise.all([api.get('/stats'), api.get('/bookings'), api.get('/rooms')])
      setStats(statsRes.data)
      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : (bookingsRes.data?.data || []))
      setRooms(Array.isArray(roomsRes.data) ? roomsRes.data : (roomsRes.data?.data || []))
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally { setIsLoading(false) }
  }

  const groupedBookings = next7Days.map((date) => {
    const dayBookings = upcomingBookings.filter((booking) => new Date(booking.date).toDateString() === date.toDateString())
    return { date, bookings: dayBookings }
  })

  const groupedByRoom = useMemo(() => {
    const roomList: Array<{ room: Room; bookings: Booking[] }> = rooms
      .filter((r) => r.isAvailable !== false)
      .map((room) => ({
        room,
        bookings: upcomingBookings.filter((b) => b.room.id === room.id).sort((a, b) => {
          const da = new Date(a.date).getTime(); const db = new Date(b.date).getTime()
          if (da !== db) return da - db
          return a.startTime.localeCompare(b.startTime)
        }),
      }))
    const seenRoomIds = new Set(roomList.map((g) => g.room.id))
    upcomingBookings.forEach((b) => {
      if (!seenRoomIds.has(b.room.id)) {
        seenRoomIds.add(b.room.id)
        roomList.push({
          room: b.room,
          bookings: upcomingBookings.filter((x) => x.room.id === b.room.id).sort((a, b) => {
            const da = new Date(a.date).getTime(); const db = new Date(b.date).getTime()
            if (da !== db) return da - db
            return a.startTime.localeCompare(b.startTime)
          }),
        })
      }
    })
    roomList.sort((a, b) => a.room.name.localeCompare(b.room.name, 'zh-CN'))
    return roomList
  }, [upcomingBookings, rooms])

  const renderBookingCard = (booking: Booking) => (
    <div key={booking.id} className="rounded-lg bg-gray-50 p-2.5 lg:p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm lg:text-base font-bold text-gray-900 inline-flex items-center gap-1.5">
          {viewMode === 'date' && <DoorOpen className="w-4 h-4 text-ocean-600 shrink-0" aria-hidden="true" />}
          {viewMode === 'room'
            ? new Date(booking.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' })
            : booking.room.name}
        </span>
        <div className="flex items-center gap-2">
          {getStatusBadge(booking.status)}
          <button onClick={() => handleSendInvitation(booking)} className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-ocean-100 text-ocean-600 hover:bg-ocean-200 transition-colors" title="邀请函">
            <InvitationIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <p className="text-xs text-gray-600 mb-0.5">
        {viewMode === 'room' ? <span className="inline-flex items-center gap-1"><DoorOpen className="w-3.5 h-3.5 text-ocean-600 shrink-0" aria-hidden="true" />包间：</span> : '客户：'}
        {viewMode === 'room' ? booking.room.name : booking.customer.name}
        {'　'}{viewMode === 'room' ? '客户：' : '手机：'}{viewMode === 'room' ? booking.customer.name : booking.customer.phone}
      </p>
      {viewMode === 'room' && <p className="text-xs text-gray-600 mb-0.5">手机：{booking.customer.phone}</p>}
      <p className="text-xs text-gray-600 mb-0.5">时间：{booking.startTime} - {booking.endTime}　人数：{booking.guestCount}</p>
      {booking.notes && <p className="text-xs text-gray-500 mb-1">备注：{booking.notes}</p>}
      <div className="flex items-center gap-2 mt-2 justify-end flex-wrap">
        {booking.status === 'pending' && (
          <>
            <button onClick={() => handleCheckin(booking.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap" title="到客"><UserCheck className="w-3.5 h-3.5" />到客</button>
            <button onClick={() => handleEdit(booking)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors whitespace-nowrap" title="编辑"><Edit className="w-3.5 h-3.5" />编辑</button>
            <button onClick={() => handleCancel(booking.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors whitespace-nowrap" title="取消"><XCircle className="w-3.5 h-3.5" />取消</button>
          </>
        )}
        {booking.status === 'dining' && (
          <button onClick={() => handleComplete(booking.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap" title="用餐结束"><CheckCircle className="w-3.5 h-3.5" />用餐结束</button>
        )}
        {booking.status === 'cancelled' && (
          <button onClick={() => handleRebook(booking)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap" title="重新预订"><RefreshCw className="w-3.5 h-3.5" />重新预订</button>
        )}
        {(booking.status === 'completed' || booking.status === 'cancelled') && <span className="text-gray-400 text-xs">--</span>}
      </div>
    </div>
  )

  if (isLoading) {
    return <div className="flex items-center justify-center bg-white min-h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600" /></div>
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">总览看板</h1>
        <button onClick={() => { setEditingBooking(null); setModalMode('create'); setIsBookingModalOpen(true) }} className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6">
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />添加预订
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.name} className={`glass-card-light flex items-center gap-3 p-3 lg:p-4 ${card.light}`}>
              <div className={`w-10 h-10 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center text-white bg-gradient-to-br ${card.gradient}`}>
                <Icon className="w-5 h-5 lg:w-6 lg:h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-xs lg:text-sm text-gray-500 truncate">{card.name}</div>
                <div className="text-xl lg:text-2xl font-bold text-gray-900">{card.value}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="glass-card-light p-4 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3 lg:mb-4">
          <h2 className="text-base lg:text-lg font-semibold text-gray-900 flex items-center">
            <div className="w-2 h-5 lg:h-6 bg-gradient-to-b from-teal-500 to-ocean-600 rounded-full mr-2 lg:mr-3" />未来7天预订
          </h2>
          <div role="tablist" aria-label="预订分组维度" className="inline-flex items-center rounded-lg sm:rounded-xl border border-ocean-200 bg-white/80 p-0.5 text-xs sm:text-sm shadow-sm w-full sm:w-auto max-w-full">
            <button role="tab" aria-selected={viewMode === 'date'} onClick={() => setViewMode('date')} className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-md sm:rounded-lg px-2 py-1 sm:px-3 sm:py-1.5 transition-all duration-200 flex-1 sm:flex-none justify-center min-w-0 ${viewMode === 'date' ? 'bg-gradient-to-br from-ocean-600 to-ocean-500 text-white shadow-md shadow-ocean-500/20' : 'text-gray-700 hover:text-ocean-700 hover:bg-ocean-50'}`}>
              <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /><span className="truncate">按日期</span>
            </button>
            <button role="tab" aria-selected={viewMode === 'room'} onClick={() => setViewMode('room')} className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-md sm:rounded-lg px-2 py-1 sm:px-3 sm:py-1.5 transition-all duration-200 flex-1 sm:flex-none justify-center min-w-0 ${viewMode === 'room' ? 'bg-gradient-to-br from-ocean-600 to-ocean-500 text-white shadow-md shadow-ocean-500/20' : 'text-gray-700 hover:text-ocean-700 hover:bg-ocean-50'}`}>
              <ListOrdered className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /><span className="truncate">按包间</span>
            </button>
          </div>
        </div>

        {viewMode === 'date' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
            {groupedBookings.map(({ date, bookings: dayBookings }) => (
              <div key={date.toISOString()} className="rounded-xl border border-gray-100 bg-white/60 p-3 lg:p-4 shadow-sm">
                <div className="text-sm font-semibold text-gray-900 mb-2">{date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}</div>
                {dayBookings.length === 0 ? <p className="text-xs lg:text-sm text-gray-500">暂无预订</p> : <div className="space-y-2">{dayBookings.map(renderBookingCard)}</div>}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
            {groupedByRoom.length === 0 ? (
              <p className="text-xs lg:text-sm text-gray-500">暂无包间信息</p>
            ) : groupedByRoom.map(({ room, bookings }) => (
              <div key={room.id} className="rounded-xl border border-gray-100 bg-white/60 p-3 lg:p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-semibold text-gray-900 inline-flex items-center gap-1.5">
                    <DoorOpen className="w-4 h-4 text-ocean-600 shrink-0" aria-hidden="true" />
                    <span className="truncate">{room.name}</span>
                  </div>
                  <span className="text-xs text-gray-500 whitespace-nowrap">{room.capacity}人 · {room.type === 'small' ? '小包' : room.type === 'medium' ? '中包' : '大包'}</span>
                </div>
                {bookings.length === 0 ? <p className="text-xs lg:text-sm text-gray-500">暂无排单</p> : (
                  <div className="space-y-2">
                    {bookings.map((b) => (
                      <div key={b.id} className="rounded-lg bg-ocean-50/60 border border-ocean-100 p-2.5">
                        <div className="text-[11px] font-medium text-gray-700 mb-1 tabular-nums">{new Date(b.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' })}</div>
                        {renderBookingCard(b)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => { setIsBookingModalOpen(false); setEditingBooking(null); setModalMode('create') }}
        onSuccess={() => { setIsBookingModalOpen(false); fetchStats() }}
        booking={editingBooking}
        mode={modalMode}
      />
      <InvitationPreview isOpen={!!previewBooking} onClose={() => setPreviewBooking(null)} booking={previewBooking} />
    </div>
  )
}
