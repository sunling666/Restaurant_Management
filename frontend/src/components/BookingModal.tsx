import { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight, DoorOpen, Clock } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Room, Customer, Booking } from '../types'

function _pad(n: number) { return n < 10 ? '0' + n : String(n) }
function _formatISO(d: Date) { return `${d.getFullYear()}-${_pad(d.getMonth() + 1)}-${_pad(d.getDate())}` }
function _parseISO(v: string): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const parts = v.split('-').map(Number)
  if (parts.some(isNaN)) return null
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  if (d.getFullYear() !== parts[0] || d.getMonth() + 1 !== parts[1] || d.getDate() !== parts[2]) return null
  return d
}
const _WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const _MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
function _buildCalendarGrid(year: number, month0: number) {
  const firstDay = new Date(year, month0, 1)
  const firstWeekday = (firstDay.getDay() + 6) % 7
  const start = new Date(year, month0, 1 - firstWeekday)
  const todayStr = _formatISO(new Date())
  const cells: Array<{ date: Date; inMonth: boolean; iso: string; isToday: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const iso = _formatISO(d)
    cells.push({ date: d, inMonth: d.getFullYear() === year && d.getMonth() === month0, iso, isToday: iso === todayStr })
  }
  return cells
}
const _YEAR_OPTIONS = (() => { const now = new Date().getFullYear(); const arr: number[] = []; for (let y = now - 10; y <= now + 10; y++) arr.push(y); return arr })()

interface BookingModalProps { isOpen: boolean; onClose: () => void; onSuccess: () => void; mode?: 'create' | 'edit' | 'rebook'; booking?: Booking | null }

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
  const dateWrapperRef = useRef<HTMLDivElement>(null)
  const datePickerRef = useRef<HTMLDivElement>(null)
  const startTimeInputRef = useRef<HTMLInputElement>(null)
  const endTimeInputRef = useRef<HTMLInputElement>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [viewYear, setViewYear] = useState(new Date().getFullYear())
  const [viewMonth0, setViewMonth0] = useState(new Date().getMonth())
  const [pickerStyle, setPickerStyle] = useState<{ top: number; left: number; width: number } | null>(null)
  const pickerRAFRef = useRef<number | null>(null)

  const calendarCells = useMemo(() => _buildCalendarGrid(viewYear, viewMonth0), [viewYear, viewMonth0])
  const gotoPrevMonth = () => { setViewMonth0((m) => (m === 0 ? (setViewYear((y) => y - 1), 11) : m - 1)) }
  const gotoNextMonth = () => { setViewMonth0((m) => (m === 11 ? (setViewYear((y) => y + 1), 0) : m + 1)) }
  const applyDate = (iso: string) => {
    const parts = iso.split('-').map(Number)
    const local = new Date(parts[0], parts[1] - 1, parts[2])
    const normalized = `${local.getFullYear()}-${_pad(local.getMonth() + 1)}-${_pad(local.getDate())}`
    setFormData({ ...formData, date: normalized }); setShowDatePicker(false)
  }
  const clearDate = () => { setFormData({ ...formData, date: '' }); setShowDatePicker(false) }
  const syncPickerPosition = () => {
    const wrapper = dateWrapperRef.current; if (!wrapper) return
    const wr = wrapper.getBoundingClientRect(); const width = 300
    setPickerStyle({ top: wr.bottom + 4, left: Math.max(4, wr.right - width), width })
  }
  const openDatePicker = () => { const sel = _parseISO(formData.date) || new Date(); setViewYear(sel.getFullYear()); setViewMonth0(sel.getMonth()); setShowDatePicker(true) }

  useEffect(() => {
    if (!showDatePicker) {
      setPickerStyle(null)
      if (pickerRAFRef.current != null) { cancelAnimationFrame(pickerRAFRef.current); pickerRAFRef.current = null }
      return
    }
    syncPickerPosition()
    let ticking = false
    const schedule = () => {
      if (ticking) return; ticking = true
      pickerRAFRef.current = requestAnimationFrame(() => { ticking = false; syncPickerPosition() })
    }
    const capPassive: AddEventListenerOptions = { capture: true, passive: true }
    window.addEventListener('scroll', schedule, capPassive)
    window.addEventListener('resize', schedule, capPassive)
    window.addEventListener('wheel', schedule, capPassive)
    window.addEventListener('touchmove', schedule, capPassive)
    window.addEventListener('touchend', schedule, capPassive)
    document.addEventListener('scroll', schedule, capPassive)
    return () => {
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule, true)
      window.removeEventListener('wheel', schedule, true)
      window.removeEventListener('touchmove', schedule, true)
      window.removeEventListener('touchend', schedule, true)
      document.removeEventListener('scroll', schedule, true)
      if (pickerRAFRef.current != null) { cancelAnimationFrame(pickerRAFRef.current); pickerRAFRef.current = null }
    }
  }, [showDatePicker])

  useEffect(() => {
    if (!showDatePicker) return
    const handleMouseDown = (e: MouseEvent) => {
      const w = dateWrapperRef.current; const p = datePickerRef.current; const target = e.target as Node
      if (w && w.contains(target)) return
      if (p && p.contains(target)) return
      setShowDatePicker(false)
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowDatePicker(false) }
    window.addEventListener('mousedown', handleMouseDown, true)
    document.addEventListener('keydown', handleKey, true)
    return () => { window.removeEventListener('mousedown', handleMouseDown, true); document.removeEventListener('keydown', handleKey, true) }
  }, [showDatePicker])

  const [formData, setFormData] = useState({
    roomId: '', customerId: '', date: '', startTime: '', endTime: '', guestCount: 1, notes: '', customerName: '', customerPhone: '',
  })

  const validatePhone = (phone: string) => {
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phone) return '请输入手机号'
    if (!phoneRegex.test(phone)) return '请输入有效的11位手机号'
    return ''
  }
  const handlePhoneChange = (value: string) => { setCustomerPhone(value); setPhoneError(validatePhone(value)) }

  useEffect(() => { if (isOpen) fetchInitialData() }, [isOpen])
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  useEffect(() => {
    if (booking) {
      setFormData({
        roomId: booking.roomId, customerId: booking.customerId, date: booking.date, startTime: booking.startTime, endTime: booking.endTime,
        guestCount: booking.guestCount, notes: booking.notes || '', customerName: booking.customer.name, customerPhone: booking.customer.phone,
      })
      setSelectedCustomer(booking.customer); setCustomerName(booking.customer.name); setCustomerPhone(booking.customer.phone)
    } else {
      setFormData({ roomId: '', customerId: '', date: '', startTime: '', endTime: '', guestCount: 1, notes: '', customerName: '', customerPhone: '' })
      setSelectedCustomer(null); setCustomerName(''); setCustomerPhone('')
    }
    setCustomerResults([]); setShowCustomerDropdown(false); setAvailableRooms([]); setPhoneError('')
  }, [booking, isOpen])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => { if (searchRef.current && !searchRef.current.contains(event.target as Node)) setShowCustomerDropdown(false) }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const delay = setTimeout(() => {
      const query = customerName.trim()
      if (query.length >= 1) searchCustomers(query)
      else { setCustomerResults([]); setShowCustomerDropdown(false) }
    }, 200)
    return () => clearTimeout(delay)
  }, [customerName])

  useEffect(() => {
    if (formData.date && formData.startTime && formData.endTime && formData.guestCount > 0) fetchAvailableRooms()
    else setAvailableRooms([])
  }, [formData.date, formData.startTime, formData.endTime, formData.guestCount])

  const fetchInitialData = async () => { try { await api.get('/rooms') } catch { toast.error('获取数据失败') } }
  const searchCustomers = async (query: string) => { try { const r = await api.get('/customers/search', { params: { q: query } }); setCustomerResults(r.data); setShowCustomerDropdown(true) } catch { /* ignore */ } }
  const fetchAvailableRooms = async () => { try { const r = await api.get('/rooms/available', { params: { date: formData.date, startTime: formData.startTime, endTime: formData.endTime, guestCount: formData.guestCount } }); setAvailableRooms(r.data) } catch { /* ignore */ } }

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer); setCustomerName(customer.name); setCustomerPhone(customer.phone)
    setFormData({ ...formData, customerId: customer.id, customerName: customer.name, customerPhone: customer.phone })
    setShowCustomerDropdown(false); setPhoneError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const phoneValidationError = validatePhone(customerPhone)
    if (phoneValidationError) { setPhoneError(phoneValidationError); return }
    if (!selectedCustomer && !customerName && !customerPhone) return toast.error('请选择客户或填写客户姓名和手机号')
    setIsSubmitting(true)
    try {
      const payload = { ...formData, customerName: customerName || formData.customerName, customerPhone: customerPhone || formData.customerPhone }
      if (mode === 'rebook') { await api.post('/bookings', payload); toast.success('重新预订成功') }
      else if (booking) { await api.put(`/bookings/${booking.id}`, payload); toast.success('预订更新成功') }
      else { await api.post('/bookings', payload); toast.success('预订创建成功') }
      onSuccess(); onClose()
    } catch (error: any) { toast.error(error.response?.data?.message || '操作失败') }
    finally { setIsSubmitting(false) }
  }

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-card w-full max-w-md flex flex-col max-h-[90vh] relative">
        <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold gradient-text">{mode === 'rebook' ? '重新预订' : booking ? '编辑预订' : '添加预订'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><X className="w-4 h-4 sm:w-5 sm:h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
          <form id="booking-form" onSubmit={handleSubmit} className="space-y-3">
            <div ref={searchRef} className="relative">
              <label htmlFor="customer-name" className="block text-xs font-semibold text-gray-800 mb-1">客户姓名</label>
              <input id="customer-name" type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} onFocus={() => customerResults.length > 0 && setShowCustomerDropdown(true)} className="input-field" placeholder="请输入姓名" />
              {showCustomerDropdown && customerResults.length > 0 && (
                <ul ref={dropdownRef} className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto hide-scrollbar">
                  {customerResults.map((customer) => (
                    <li key={customer.id} onClick={() => handleSelectCustomer(customer)} className="px-4 py-2 hover:bg-ocean-50 cursor-pointer text-sm">
                      <div className="font-medium text-gray-900">{customer.name}</div>
                      <div className="text-xs text-gray-500">{customer.phone}</div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3">
                <label htmlFor="customer-phone" className="block text-xs font-semibold text-gray-800 mb-1">手机号</label>
                <input id="customer-phone" type="tel" required maxLength={11} value={customerPhone} onChange={(e) => handlePhoneChange(e.target.value)} className={`input-field ${phoneError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} placeholder="请输入手机号" />
                {phoneError && <p className="mt-1 text-xs text-red-600">{phoneError}</p>}
              </div>
              {selectedCustomer && <p className="text-xs text-ocean-600 mt-1">已选择：{selectedCustomer.name}（{selectedCustomer.phone}）</p>}
            </div>
            <div>
              <label htmlFor="guest-count" className="block text-xs font-semibold text-gray-800 mb-1">用餐人数</label>
              <input id="guest-count" type="number" required min="1" value={formData.guestCount} onChange={(e) => setFormData({ ...formData, guestCount: parseInt(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label htmlFor="booking-date" className="block text-xs font-semibold text-gray-800 mb-1">预订日期</label>
              <div ref={dateWrapperRef} id="booking-date" onClick={openDatePicker} className={`input-field cursor-pointer flex items-center gap-2 select-none ${showDatePicker ? '!ring-2 !ring-ocean-500 !border-transparent' : ''}`}>
                <span className={formData.date ? 'text-gray-900 truncate' : 'text-gray-400 truncate'}>{formData.date ? formData.date : '请选择预订日期'}</span>
                <span className="ml-auto shrink-0 inline-flex items-center text-ocean-500 select-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                </span>
              </div>
              <input type="text" required tabIndex={-1} value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="sr-only" aria-hidden="true" />
            </div>
            {showDatePicker && pickerStyle && createPortal(
              <div ref={datePickerRef} onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: pickerStyle.top, left: pickerStyle.left, width: pickerStyle.width, zIndex: 99999 }} className="select-none rounded-xl bg-white/95 backdrop-blur-sm border-2 border-ocean-200 shadow-lg shadow-black/10">
                <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-200">
                  <select value={viewYear} onChange={(e) => setViewYear(parseInt(e.target.value, 10))} className="flex-1 min-w-0 px-2 py-1 text-sm rounded-md border border-gray-200 bg-white focus:outline-none focus:ring-1 focus:ring-ocean-500">
                    {_YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}年</option>)}
                  </select>
                  <button type="button" onClick={gotoPrevMonth} className="shrink-0 p-1 rounded-md hover:bg-gray-100 text-gray-600" aria-label="上个月"><ChevronLeft className="w-4 h-4" /></button>
                  <button type="button" onClick={gotoNextMonth} className="shrink-0 p-1 rounded-md hover:bg-gray-100 text-gray-600" aria-label="下个月"><ChevronRight className="w-4 h-4" /></button>
                  <span className="shrink-0 text-sm font-medium text-gray-700 w-12 text-right tabular-nums">{_MONTH_NAMES[viewMonth0]}</span>
                  <button type="button" onClick={clearDate} className="shrink-0 text-[12px] px-2 py-1 rounded-md text-gray-600 hover:text-ocean-600 hover:bg-ocean-50 border border-transparent hover:border-ocean-200">清除</button>
                </div>
                <div className="grid grid-cols-7 gap-1 px-3 pt-2 pb-1 text-[11px] font-medium text-gray-500">{_WEEK_LABELS.map((w) => <div key={w} className="text-center leading-7">{w}</div>)}</div>
                <div className="grid grid-cols-7 gap-1 px-3 pb-2">
                  {calendarCells.map((cell, idx) => {
                    const isSelected = formData.date === cell.iso
                    return (
                      <button key={cell.iso + '-' + idx} type="button" onClick={() => applyDate(cell.iso)} className={[
                        'text-xs rounded-md tabular-nums leading-7 h-7 transition-colors',
                        cell.inMonth ? 'text-gray-800' : 'text-gray-300',
                        isSelected ? 'bg-ocean-500 text-white font-semibold shadow-sm shadow-ocean-500/20' : cell.isToday ? 'font-semibold text-ocean-600 ring-1 ring-inset ring-ocean-200 bg-ocean-50/60 hover:bg-ocean-50' : 'hover:bg-ocean-50 hover:text-ocean-600',
                      ].join(' ')} title={cell.iso}>{cell.date.getDate()}</button>
                    )
                  })}
                </div>
              </div>, document.body
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start-time" className="block text-xs font-semibold text-gray-800 mb-1">开始时间</label>
                <div onClick={() => { const el = startTimeInputRef.current; if (!el) return; try { if (typeof (el as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') (el as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); else { el.focus(); try { el.click() } catch { /* ignore */ } } } catch { el.focus() } }} className="input-field cursor-pointer flex items-center gap-2 select-none">
                  <span className={formData.startTime ? 'text-gray-900' : 'text-gray-400'}>{formData.startTime || '请选择开始时间'}</span>
                  <Clock className="w-4 h-4 ml-auto text-gray-400 shrink-0" aria-hidden="true" />
                </div>
                <input ref={startTimeInputRef} id="start-time" type="time" required tabIndex={-1} aria-hidden="true" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} className="sr-only" />
              </div>
              <div>
                <label htmlFor="end-time" className="block text-xs font-semibold text-gray-800 mb-1">结束时间</label>
                <div onClick={() => { const el = endTimeInputRef.current; if (!el) return; try { if (typeof (el as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') (el as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); else { el.focus(); try { el.click() } catch { /* ignore */ } } } catch { el.focus() } }} className="input-field cursor-pointer flex items-center gap-2 select-none">
                  <span className={formData.endTime ? 'text-gray-900' : 'text-gray-400'}>{formData.endTime || '请选择结束时间'}</span>
                  <Clock className="w-4 h-4 ml-auto text-gray-400 shrink-0" aria-hidden="true" />
                </div>
                <input ref={endTimeInputRef} id="end-time" type="time" required tabIndex={-1} aria-hidden="true" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} className="sr-only" />
              </div>
            </div>
            <div>
              <label htmlFor="notes" className="block text-xs font-semibold text-gray-800 mb-1">备注</label>
              <textarea id="notes" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="input-field" rows={3} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800 mb-1">可用包间</label>
              {availableRooms.length === 0 ? <p className="text-xs text-gray-500">请完善日期、时间和人数以查看可用包间</p> : (
                <div className="space-y-2 max-h-40 overflow-y-auto hide-scrollbar">
                  {availableRooms.map((room) => (
                    <label key={room.id} className={`flex items-center justify-between p-2 border rounded-lg cursor-pointer ${formData.roomId === room.id ? 'border-ocean-500 bg-ocean-50' : 'border-gray-200'}`}>
                      <div>
                        <div className="text-sm font-medium text-gray-900 inline-flex items-center gap-1.5"><DoorOpen className="w-3.5 h-3.5 text-ocean-600 shrink-0" aria-hidden="true" />{room.name}</div>
                        <div className="text-xs text-gray-500">{room.capacity}人 · {room.type === 'small' ? '小包' : room.type === 'medium' ? '中包' : '大包'}</div>
                      </div>
                      <input type="radio" name="room" required checked={formData.roomId === room.id} onChange={() => setFormData({ ...formData, roomId: room.id })} />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>
        <div className="flex flex-row space-x-2 sm:justify-end p-3 sm:p-4 border-t border-gray-200">
          <button type="button" onClick={onClose} className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm text-center">取消</button>
          <button type="submit" form="booking-form" disabled={isSubmitting} className="flex-1 btn-primary disabled:opacity-50 text-sm text-center">{isSubmitting ? '保存中...' : '确定'}</button>
        </div>
      </div>
    </div>, document.body
  )
}
