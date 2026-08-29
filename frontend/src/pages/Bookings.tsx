import { useState, useEffect, useRef } from 'react'
import { Plus, Edit, ScrollText, UserCheck, XCircle, CheckCircle, RefreshCw, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import BookingModal from '../components/BookingModal'
import InvitationPreview from '../components/InvitationPreview'
import { Room, Booking } from '../types'

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'rebook'>('create')
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [filters, setFilters] = useState({
    roomId: '',
    customerId: '',
    date: '',
    status: '',
    search: '',
  })
  const [sortBy, setSortBy] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const dateInputRef = useRef<HTMLInputElement>(null)
  const debounceTimerRef = useRef<number | null>(null)

  const totalPages = Math.ceil(total / pageSize)

  const fetchData = async (currentFilters: typeof filters) => {
    try {
      const params = new URLSearchParams()
      if (currentFilters.roomId) params.append('roomId', currentFilters.roomId)
      if (currentFilters.customerId) params.append('customerId', currentFilters.customerId)
      if (currentFilters.date) params.append('date', currentFilters.date)
      if (currentFilters.status) params.append('status', currentFilters.status)
      if (currentFilters.search) params.append('search', currentFilters.search)
      params.append('sortBy', sortBy)
      params.append('sortOrder', sortOrder)
      params.append('page', String(page))
      params.append('pageSize', String(pageSize))

      const [bookingsRes, roomsRes] = await Promise.all([
        api.get(`/bookings?${params.toString()}`),
        api.get('/rooms'),
      ])
      setBookings(bookingsRes.data.data)
      setTotal(bookingsRes.data.total)
      setRooms(Array.isArray(roomsRes.data) ? roomsRes.data : (roomsRes.data?.data || []))
    } catch (error) {
      toast.error('获取数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSortChange = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('desc')
    }
    setPage(1)
    fetchData(filters)
  }

  const getSortIcon = (field: string) => {
    if (sortBy !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 ml-1 text-gray-400" />
    }
    return sortOrder === 'asc' 
      ? <ArrowUp className="w-3.5 h-3.5 ml-1 text-ocean-600" />
      : <ArrowDown className="w-3.5 h-3.5 ml-1 text-ocean-600" />
  }

  useEffect(() => {
    fetchData(filters)
  }, [page, pageSize])

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    const next = { ...filters, [name]: value }
    setFilters(next)
    setPage(1)

    if (name === 'search') {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = window.setTimeout(() => {
        fetchData(next)
      }, 300)
    } else {
      fetchData(next)
    }
  }

  const handleSendInvitation = (booking: Booking) => {
    setPreviewBooking(booking)
  }

  const handleEdit = (booking: Booking) => {
    setEditingBooking(booking)
    setModalMode('edit')
    setIsModalOpen(true)
  }

  const handleRebook = (booking: Booking) => {
    setEditingBooking(booking)
    setModalMode('rebook')
    setIsModalOpen(true)
  }

  const handleCancel = async (id: string) => {
    if (!confirm('确定要取消这个预定吗？')) return
    try {
      await api.post(`/bookings/${id}/cancel`)
      toast.success('预定已取消')
      fetchData(filters)
    } catch (error) {
      toast.error('操作失败')
    }
  }

  const handleCheckin = async (id: string) => {
    try {
      await api.post(`/bookings/${id}/checkin`)
      toast.success('已确认到客')
      fetchData(filters)
    } catch (error: any) {
      toast.error(error.response?.data?.message || '确认到客失败')
    }
  }

  const handleComplete = async (id: string) => {
    try {
      await api.post(`/bookings/${id}/complete`)
      toast.success('用餐已结束')
      fetchData(filters)
    } catch (error: any) {
      toast.error(error.response?.data?.message || '结束用餐失败')
    }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      dining: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
      completed: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    }
    const labels: Record<string, string> = {
      pending: '待到客',
      dining: '用餐中',
      completed: '已完成',
      cancelled: '已取消',
    }
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status] || 'bg-gray-200 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center bg-white min-h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 lg:mb-6 gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">预定管理</h1>
        <button
          onClick={() => { setEditingBooking(null); setIsModalOpen(true) }}
          className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"
        >
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          添加预定
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card-light p-3 sm:p-4 mb-4 lg:mb-6">
        <div className="grid grid-cols-4 gap-3">
          <div className="w-full">
            <select
              id="filter-room"
              name="roomId"
              value={filters.roomId}
              onChange={handleFilterChange}
              className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2"
            >
              <option value="">全部包间</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </div>
          <div className="w-full">
            <div className="relative">
              <input
                ref={dateInputRef}
                type="date"
                className="sr-only"
                value={filters.date}
                onChange={handleFilterChange}
              />
              <input
                id="filter-date"
                type="text"
                name="date"
                value={filters.date}
                readOnly
                placeholder="请选择日期"
                onClick={() => dateInputRef.current?.showPicker()}
                onFocus={() => dateInputRef.current?.showPicker()}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2"
              />
            </div>
          </div>
          <div className="w-full">
            <select
              id="filter-status"
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2"
            >
              <option value="">全部状态</option>
              <option value="pending">待到客</option>
              <option value="dining">用餐中</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
          </div>
          <div className="w-full">
            <input
              id="filter-search"
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="搜索客户或备注"
              className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2"
            />
          </div>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  <button onClick={() => handleSortChange('createdAt')} className="inline-flex items-center">
                    创建时间
                    {getSortIcon('createdAt')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  <button onClick={() => handleSortChange('date')} className="inline-flex items-center">
                    预定时间
                    {getSortIcon('date')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">包间</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">客户</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">手机号</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">人数</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">状态</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">备注</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(bookings || []).map((booking) => (
                <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {new Date(booking.createdAt).toLocaleString('zh-CN', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(booking.date).toLocaleDateString('zh-CN', {
                      month: '2-digit',
                      day: '2-digit',
                    })} {booking.startTime}-{booking.endTime}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.room.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.customer.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.customer.phone}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.guestCount}人
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(booking.status)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {booking.notes || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                    <div className="flex items-center gap-2">
                      {booking.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleCheckin(booking.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors"
                            title="确认到客"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            确认到客
                          </button>
                          <button
                            onClick={() => handleSendInvitation(booking)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"
                            title="邀请函"
                          >
                            <ScrollText className="w-3.5 h-3.5" />
                            邀请函
                          </button>
                          <button
                            onClick={() => handleEdit(booking)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"
                            title="编辑"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            编辑
                          </button>
                          <button
                            onClick={() => handleCancel(booking.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"
                            title="取消预定"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            取消预定
                          </button>
                        </>
                      )}
                      {booking.status === 'dining' && (
                        <>
                          <button
                            onClick={() => handleComplete(booking.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors"
                            title="用餐结束"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            用餐结束
                          </button>
                        </>
                      )}
                      {booking.status === 'cancelled' && (
                        <button
                          onClick={() => handleRebook(booking)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors"
                          title="重新预定"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          重新预定
                        </button>
                      )}
                      {(booking.status === 'completed' || booking.status === 'cancelled') && (
                        <span className="text-gray-400">--</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {(bookings || []).map((booking) => (
          <div key={booking.id} className="glass-card-light p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">预定时间：{new Date(booking.date).toLocaleDateString('zh-CN', {
                  month: '2-digit',
                  day: '2-digit',
                })} {booking.startTime}-{booking.endTime}</h3>
                <p className="text-xs text-gray-500 mt-0.5">创建时间：{new Date(booking.createdAt).toLocaleString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                })}</p>
                <p className="text-xs text-gray-500 mt-0.5">{booking.room.name} · {booking.customer.name} · {booking.customer.phone}</p>
              </div>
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
            <div className="space-y-1 text-xs text-gray-600 mb-3">
              <p>人数：{booking.guestCount}人</p>
              {booking.notes && <p>备注：{booking.notes}</p>}
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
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
                <>
                  <button
                    onClick={() => handleComplete(booking.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap"
                    title="用餐结束"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    用餐结束
                  </button>
                </>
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

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span>共 {total} 条，第 {page} / {totalPages} 页</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1 px-2"
            >
              <option value="5">5条/页</option>
              <option value="10">10条/页</option>
              <option value="20">20条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              上一页
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <BookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setModalMode('create')
          setEditingBooking(null)
        }}
        onSuccess={() => {
          setIsModalOpen(false)
          fetchData(filters)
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
