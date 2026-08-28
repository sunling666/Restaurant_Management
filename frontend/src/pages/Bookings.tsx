import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Mail, X } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

interface Room {
  id: string
  name: string
  capacity: number
}

interface Customer {
  id: string
  name: string
  email: string
  phone: string
}

interface Booking {
  id: string
  roomId: string
  customerId: string
  date: string
  startTime: string
  endTime: string
  guestCount: number
  status: 'confirmed' | 'pending' | 'cancelled'
  notes: string
  room: Room
  customer: Customer
}

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null)
  const [formData, setFormData] = useState({
    roomId: '',
    customerId: '',
    date: '',
    startTime: '',
    endTime: '',
    guestCount: 1,
    notes: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [bookingsRes, roomsRes, customersRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/rooms'),
        api.get('/customers'),
      ])
      setBookings(bookingsRes.data)
      setRooms(roomsRes.data)
      setCustomers(customersRes.data)
    } catch (error) {
      toast.error('获取数据失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingBooking) {
        await api.put(`/bookings/${editingBooking.id}`, formData)
        toast.success('预定更新成功')
      } else {
        await api.post('/bookings', formData)
        toast.success('预定创建成功')
      }
      setIsModalOpen(false)
      setEditingBooking(null)
      setFormData({ roomId: '', customerId: '', date: '', startTime: '', endTime: '', guestCount: 1, notes: '' })
      fetchData()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleSendInvitation = async (bookingId: string) => {
    try {
      await api.post(`/bookings/${bookingId}/send-invitation`)
      toast.success('邀请函发送成功！')
    } catch (error: any) {
      toast.error(error.response?.data?.message || '发送邀请函失败')
    }
  }

  const handleEdit = (booking: Booking) => {
    setEditingBooking(booking)
    setFormData({
      roomId: booking.roomId,
      customerId: booking.customerId,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      guestCount: booking.guestCount,
      notes: booking.notes,
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要取消这个预定吗？')) return
    try {
      await api.delete(`/bookings/${id}`)
      toast.success('预定取消成功')
      fetchData()
    } catch (error) {
      toast.error('操作失败')
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      confirmed: 'bg-gradient-to-r from-ocean-500 to-ocean-600 text-white',
      pending: 'bg-gradient-to-r from-teal-500 to-teal-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    }
    const labels = { confirmed: '已确认', pending: '待确认', cancelled: '已取消' }
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    )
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 lg:mb-6 gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">预定管理</h1>
        <button
          onClick={() => { setEditingBooking(null); setFormData({ roomId: '', customerId: '', date: '', startTime: '', endTime: '', guestCount: 1, notes: '' }); setIsModalOpen(true) }}
          className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"
        >
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          新建预定
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">包间</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">客户</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">日期</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">时间</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">人数</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">状态</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {bookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {booking.room.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.customer.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.startTime} - {booking.endTime}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {booking.guestCount}人
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(booking.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {booking.status !== 'cancelled' && (
                      <button
                        onClick={() => handleSendInvitation(booking.id)}
                        className="text-ocean-600 hover:text-ocean-900 mr-4 transition-colors"
                        title="发送邀请函"
                      >
                        <Mail className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleEdit(booking)}
                      className="text-ocean-600 hover:text-ocean-900 mr-4 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(booking.id)}
                      className="text-red-600 hover:text-red-900 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {bookings.map((booking) => (
          <div key={booking.id} className="glass-card-light p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">{booking.room.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{booking.customer.name}</p>
              </div>
              {getStatusBadge(booking.status)}
            </div>
            <div className="space-y-1 text-xs text-gray-600 mb-3">
              <p>日期：{booking.date}</p>
              <p>时间：{booking.startTime} - {booking.endTime}</p>
              <p>人数：{booking.guestCount}人</p>
            </div>
            <div className="flex items-center justify-end space-x-3">
              {booking.status !== 'cancelled' && (
                <button
                  onClick={() => handleSendInvitation(booking.id)}
                  className="text-ocean-600 hover:text-ocean-900 transition-colors"
                  title="发送邀请函"
                >
                  <Mail className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => handleEdit(booking)}
                className="text-ocean-600 hover:text-ocean-900 transition-colors"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(booking.id)}
                className="text-red-600 hover:text-red-900 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="w-full lg:pl-56 p-4">
            <div className="glass-card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold gradient-text">{editingBooking ? '编辑预定' : '新建预定'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">包间</label>
                <select
                  required
                  value={formData.roomId}
                  onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                  className="input-field"
                >
                  <option value="">请选择包间</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}（{room.capacity}人）
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">客户</label>
                <select
                  required
                  value={formData.customerId}
                  onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                  className="input-field"
                >
                  <option value="">请选择客户</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">日期</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">开始时间</label>
                  <input
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">结束时间</label>
                  <input
                    type="time"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">人数</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.guestCount}
                  onChange={(e) => setFormData({ ...formData, guestCount: parseInt(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">备注</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="input-field"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}