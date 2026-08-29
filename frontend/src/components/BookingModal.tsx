import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Room, Customer, Booking } from '../types'

interface BookingModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  mode?: 'create' | 'edit' | 'rebook'
  booking?: Booking | null
}

export default function BookingModal({ isOpen, onClose, onSuccess, mode = 'create', booking }: BookingModalProps) {
  const [customerResults, setCustomerResults] = useState<Customer[]>([])
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [availableRooms, setAvailableRooms] = useState<Room[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [phoneError, setPhoneError] = useState('')
  const searchRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLUListElement>(null)
  const dateInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    roomId: '',
    customerId: '',
    date: '',
    startTime: '',
    endTime: '',
    guestCount: 1,
    notes: '',
    customerName: '',
    customerPhone: '',
  })

  const validatePhone = (phone: string) => {
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phone) {
      return '请输入手机号'
    }
    if (!phoneRegex.test(phone)) {
      return '请输入有效的11位手机号'
    }
    return ''
  }

  const handlePhoneChange = (value: string) => {
    setCustomerPhone(value)
    const error = validatePhone(value)
    setPhoneError(error)
  }

  useEffect(() => {
    if (isOpen) {
      fetchInitialData()
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    if (booking) {
      setFormData({
        roomId: booking.roomId,
        customerId: booking.customerId,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        guestCount: booking.guestCount,
        notes: booking.notes || '',
        customerName: booking.customer.name,
        customerPhone: booking.customer.phone,
      })
      setSelectedCustomer(booking.customer)
      setCustomerName(booking.customer.name)
      setCustomerPhone(booking.customer.phone)
    } else {
      setFormData({
        roomId: '',
        customerId: '',
        date: '',
        startTime: '',
        endTime: '',
        guestCount: 1,
        notes: '',
        customerName: '',
        customerPhone: '',
      })
      setSelectedCustomer(null)
      setCustomerName('')
      setCustomerPhone('')
    }
    setCustomerResults([])
    setShowCustomerDropdown(false)
    setAvailableRooms([])
    setPhoneError('')
  }, [booking, isOpen])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowCustomerDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const delay = setTimeout(() => {
      const query = customerName.trim()
      if (query.length >= 1) {
        searchCustomers(query)
      } else {
        setCustomerResults([])
        setShowCustomerDropdown(false)
      }
    }, 200)
    return () => clearTimeout(delay)
  }, [customerName])

  useEffect(() => {
    if (formData.date && formData.startTime && formData.endTime && formData.guestCount > 0) {
      fetchAvailableRooms()
    } else {
      setAvailableRooms([])
    }
  }, [formData.date, formData.startTime, formData.endTime, formData.guestCount])

  const fetchInitialData = async () => {
    try {
      await api.get('/rooms')
    } catch (error) {
      toast.error('获取数据失败')
    }
  }

  const searchCustomers = async (query: string) => {
    try {
      const response = await api.get('/customers/search', { params: { q: query } })
      setCustomerResults(response.data)
      setShowCustomerDropdown(true)
    } catch (error) {
      console.error('搜索客户失败', error)
    }
  }

  const fetchAvailableRooms = async () => {
    try {
      const response = await api.get('/rooms/available', {
        params: {
          date: formData.date,
          startTime: formData.startTime,
          endTime: formData.endTime,
          guestCount: formData.guestCount,
        },
      })
      setAvailableRooms(response.data)
    } catch (error) {
      console.error('查询可用包间失败', error)
    }
  }

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCustomerName(customer.name)
    setCustomerPhone(customer.phone)
    setFormData({ ...formData, customerId: customer.id, customerName: customer.name, customerPhone: customer.phone })
    setShowCustomerDropdown(false)
    setPhoneError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const phoneValidationError = validatePhone(customerPhone)
    if (phoneValidationError) {
      setPhoneError(phoneValidationError)
      return
    }
    if (!selectedCustomer && !customerName && !customerPhone) {
      return toast.error('请选择客户或填写客户姓名和手机号')
    }
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        customerName: customerName || formData.customerName,
        customerPhone: customerPhone || formData.customerPhone,
      }
      if (mode === 'rebook') {
        await api.post('/bookings', payload)
        toast.success('重新预定成功')
      } else if (booking) {
        await api.put(`/bookings/${booking.id}`, payload)
        toast.success('预定更新成功')
      } else {
        await api.post('/bookings', payload)
        toast.success('预定创建成功')
      }
      onSuccess()
      onClose()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-card w-full max-w-md flex flex-col max-h-[90vh] relative">
        <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold gradient-text">
            {mode === 'rebook' ? '重新预定' : booking ? '编辑预定' : '添加预定'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
          <form id="booking-form" onSubmit={handleSubmit} className="space-y-3">
            <div ref={searchRef} className="relative">
              <label htmlFor="customer-name" className="block text-xs font-medium text-gray-700 mb-1">客户姓名</label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                onFocus={() => customerResults.length > 0 && setShowCustomerDropdown(true)}
                className="input-field"
                placeholder="输入姓名查询客户"
              />
              {showCustomerDropdown && customerResults.length > 0 && (
                <ul
                  ref={dropdownRef}
                  className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto hide-scrollbar"
                >
                  {customerResults.map((customer) => (
                    <li
                      key={customer.id}
                      onClick={() => handleSelectCustomer(customer)}
                      className="px-4 py-2 hover:bg-ocean-50 cursor-pointer text-sm"
                    >
                      <div className="font-medium text-gray-900">{customer.name}</div>
                      <div className="text-xs text-gray-500">{customer.phone}</div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3">
                <label htmlFor="customer-phone" className="block text-xs font-medium text-gray-500 mb-1">手机号</label>
                <input
                  id="customer-phone"
                  type="tel"
                  required
                  maxLength={11}
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`input-field ${phoneError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="请输入手机号"
                />
                {phoneError && (
                  <p className="mt-1 text-xs text-red-600">{phoneError}</p>
                )}
              </div>
              {selectedCustomer && (
                <p className="text-xs text-ocean-600 mt-1">已选择：{selectedCustomer.name}（{selectedCustomer.phone}）</p>
              )}
            </div>

            <div>
              <label htmlFor="guest-count" className="block text-xs font-medium text-gray-700 mb-1">用餐人数</label>
              <input
                id="guest-count"
                type="number"
                required
                min="1"
                value={formData.guestCount}
                onChange={(e) => setFormData({ ...formData, guestCount: parseInt(e.target.value) })}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="notes" className="block text-xs font-medium text-gray-700 mb-1">备注</label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input-field"
                rows={3}
              />
            </div>

            <div>
              <label htmlFor="booking-date" className="block text-xs font-medium text-gray-700 mb-1">预定日期</label>
              <div className="relative">
                <input
                  ref={dateInputRef}
                  type="date"
                  className="sr-only"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
                <input
                  id="booking-date"
                  type="text"
                  required
                  value={formData.date}
                  readOnly
                  placeholder="请选择日期"
                  onClick={() => dateInputRef.current?.showPicker()}
                  onFocus={() => dateInputRef.current?.showPicker()}
                  className="input-field cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start-time" className="block text-xs font-medium text-gray-700 mb-1">开始时间</label>
                <div className="relative">
                  <input
                    id="start-time"
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="input-field cursor-pointer"
                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="end-time" className="block text-xs font-medium text-gray-700 mb-1">结束时间</label>
                <div className="relative">
                  <input
                    id="end-time"
                    type="time"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="input-field cursor-pointer"
                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">可用包间</label>
              {availableRooms.length === 0 ? (
                <p className="text-xs text-gray-500">请完善日期、时间和人数以查看可用包间</p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto hide-scrollbar">
                  {availableRooms.map((room) => (
                    <label
                      key={room.id}
                      className={`flex items-center justify-between p-2 border rounded-lg cursor-pointer ${
                        formData.roomId === room.id ? 'border-ocean-500 bg-ocean-50' : 'border-gray-200'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-gray-900">{room.name}</div>
                        <div className="text-xs text-gray-500">{room.capacity}人 · {room.type === 'small' ? '小包' : room.type === 'medium' ? '中包' : '大包'}</div>
                      </div>
                      <input
                        type="radio"
                        name="room"
                        required
                        checked={formData.roomId === room.id}
                        onChange={() => setFormData({ ...formData, roomId: room.id })}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="flex flex-row space-x-2 sm:justify-end p-3 sm:p-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm text-center"
          >
            取消
          </button>
          <button
            type="submit"
            form="booking-form"
            disabled={isSubmitting}
            className="flex-1 btn-primary disabled:opacity-50 text-sm text-center"
          >
            {isSubmitting ? '保存中...' : '确定'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
