import { useState, useEffect, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Edit, UserCheck, XCircle, CheckCircle, RefreshCw, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, DoorOpen } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import BookingModal from '../components/BookingModal'
import InvitationPreview from '../components/InvitationPreview'
import { Room, Booking } from '../types'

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

function pad(n: number) { return n < 10 ? '0' + n : String(n) }
function formatISO(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
function parseISO(v: string): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const parts = v.split('-').map(Number)
  if (parts.some(isNaN)) return null
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  if (d.getFullYear() !== parts[0] || d.getMonth() + 1 !== parts[1] || d.getDate() !== parts[2]) return null
  return d
}
const WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
function buildCalendarGrid(year: number, month0: number) {
  const firstDay = new Date(year, month0, 1)
  const firstWeekday = (firstDay.getDay() + 6) % 7
  const start = new Date(year, month0, 1 - firstWeekday)
  const todayStr = formatISO(new Date())
  const cells: Array<{ date: Date; inMonth: boolean; iso: string; isToday: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const iso = formatISO(d)
    cells.push({ date: d, inMonth: d.getFullYear() === year && d.getMonth() === month0, iso, isToday: iso === todayStr })
  }
  return cells
}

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
  const [filters, setFilters] = useState({ roomId: '', customerId: '', date: '', status: '', search: '' })
  const [sortBy, setSortBy] = useState<string>('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const debounceTimerRef = useRef<number | null>(null)
  const filterDateRef = useRef<HTMLInputElement>(null)
  const dateFilterWrapperRef = useRef<HTMLDivElement>(null)
  const customPickerRef = useRef<HTMLDivElement>(null)

  const [showDatePicker, setShowDatePicker] = useState(false)
  const todayInit = useMemo(() => { const d = parseISO(filters.date) || new Date(); return { year: d.getFullYear(), month0: d.getMonth() } }, [])
  const [viewYear, setViewYear] = useState(todayInit.year)
  const [viewMonth0, setViewMonth0] = useState(todayInit.month0)
  const YEAR_OPTIONS = useMemo(() => { const now = new Date().getFullYear(); const arr: number[] = []; for (let y = now - 10; y <= now + 10; y++) arr.push(y); return arr }, [])
  const MONTH_NAMES = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']
  const calendarCells = useMemo(() => buildCalendarGrid(viewYear, viewMonth0), [viewYear, viewMonth0])

  const gotoPrevMonth = () => { setViewMonth0((m) => (m === 0 ? (setViewYear((y) => y - 1), 11) : m - 1)) }
  const gotoNextMonth = () => { setViewMonth0((m) => (m === 11 ? (setViewYear((y) => y + 1), 0) : m + 1)) }
  const openDatePicker = () => { const sel = parseISO(filters.date) || new Date(); setViewYear(sel.getFullYear()); setViewMonth0(sel.getMonth()); setShowDatePicker(true) }
  const closeDatePicker = () => setShowDatePicker(false)
  const applyDate = (iso: string) => {
    const parts = iso.split('-').map(Number)
    const local = new Date(parts[0], parts[1] - 1, parts[2])
    const normalized = `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`
    handleFilterChange({ target: { name: 'date', value: normalized } } as React.ChangeEvent<HTMLInputElement>)
    closeDatePicker()
  }
  const clearDate = () => { handleFilterChange({ target: { name: 'date', value: '' } } as React.ChangeEvent<HTMLInputElement>); closeDatePicker() }

  const [pickerStyle, setPickerStyle] = useState<{ top: number; left: number; width: number } | null>(null)
  const pickerPositionRAFRef = useRef<number | null>(null)
  const syncPickerPosition = () => {
    const wrapper = dateFilterWrapperRef.current
    if (!wrapper) return
    const wr = wrapper.getBoundingClientRect()
    const width = 300
    setPickerStyle({ top: wr.bottom + 4, left: Math.max(4, wr.right - width), width })
  }

  useEffect(() => {
    if (!showDatePicker) {
      setPickerStyle(null)
      if (pickerPositionRAFRef.current != null) { cancelAnimationFrame(pickerPositionRAFRef.current); pickerPositionRAFRef.current = null }
      return
    }
    syncPickerPosition()
    let ticking = false
    const schedule = () => {
      if (ticking) return
      ticking = true
      pickerPositionRAFRef.current = requestAnimationFrame(() => { ticking = false; syncPickerPosition() })
    }
    const capPassive: AddEventListenerOptions = { capture: true, passive: true }
    window.addEventListener('scroll', schedule, capPassive)
    window.addEventListener('resize', schedule, capPassive)
    window.addEventListener('wheel', schedule, capPassive)
    window.addEventListener('touchmove', schedule, capPassive)
    window.addEventListener('touchend', schedule, capPassive)
    window.addEventListener('touchstart', schedule, capPassive)
    document.addEventListener('scroll', schedule, capPassive)
    return () => {
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule, true)
      window.removeEventListener('wheel', schedule, true)
      window.removeEventListener('touchmove', schedule, true)
      window.removeEventListener('touchend', schedule, true)
      window.removeEventListener('touchstart', schedule, true)
      document.removeEventListener('scroll', schedule, true)
      if (pickerPositionRAFRef.current != null) { cancelAnimationFrame(pickerPositionRAFRef.current); pickerPositionRAFRef.current = null }
    }
  }, [showDatePicker])

  useEffect(() => {
    if (!showDatePicker) return
    const handleMouseDown = (e: MouseEvent) => {
      const wrapper = dateFilterWrapperRef.current; const picker = customPickerRef.current; const target = e.target as Node
      if (wrapper && wrapper.contains(target)) return
      if (picker && picker.contains(target)) return
      closeDatePicker()
    }
    const handleTouchStart = (e: TouchEvent) => {
      const wrapper = dateFilterWrapperRef.current; const picker = customPickerRef.current
      const target = (e.touches && e.touches[0] && e.target) as Node | null
      if (!target) return
      if (wrapper && wrapper.contains(target)) return
      if (picker && picker.contains(target)) return
      closeDatePicker()
    }
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDatePicker() }
    window.addEventListener('mousedown', handleMouseDown, true)
    window.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true })
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.removeEventListener('mousedown', handleMouseDown, true)
      window.removeEventListener('touchstart', handleTouchStart, true)
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [showDatePicker])

  const totalPages = Math.ceil(total / pageSize)

  const fetchData = async (currentFilters: typeof filters) => {
    try {
      const params = new URLSearchParams()
      if (currentFilters.roomId) params.append('roomId', currentFilters.roomId)
      if (currentFilters.customerId) params.append('customerId', currentFilters.customerId)
      if (currentFilters.date) params.append('date', currentFilters.date)
      if (currentFilters.status) params.append('status', currentFilters.status)
      if (currentFilters.search) params.append('search', currentFilters.search)
      params.append('sortBy', sortBy); params.append('sortOrder', sortOrder)
      params.append('page', String(page)); params.append('pageSize', String(pageSize))
      const [bookingsRes, roomsRes] = await Promise.all([api.get(`/bookings?${params.toString()}`), api.get('/rooms')])
      setBookings(bookingsRes.data.data)
      setTotal(bookingsRes.data.total)
      setRooms(Array.isArray(roomsRes.data) ? roomsRes.data : (roomsRes.data?.data || []))
    } catch { toast.error('获取数据失败') } finally { setIsLoading(false) }
  }

  const handleSortChange = (field: string) => {
    if (sortBy === field) setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    else { setSortBy(field); setSortOrder('desc') }
    setPage(1)
  }
  const getSortIcon = (field: string) => {
    if (sortBy !== field) return <ArrowUpDown className="w-3.5 h-3.5 ml-1 text-gray-400" />
    return sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 ml-1 text-ocean-600" /> : <ArrowDown className="w-3.5 h-3.5 ml-1 text-ocean-600" />
  }

  useEffect(() => { fetchData(filters) }, [page, pageSize, filters, sortBy, sortOrder])

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    const next = { ...filters, [name]: value }
    setFilters(next); setPage(1)
    if (name === 'search') {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = window.setTimeout(() => fetchData(next), 300)
    }
  }

  const handleSendInvitation = (booking: Booking) => setPreviewBooking(booking)
  const handleEdit = (booking: Booking) => { setEditingBooking(booking); setModalMode('edit'); setIsModalOpen(true) }
  const handleRebook = (booking: Booking) => { setEditingBooking(booking); setModalMode('rebook'); setIsModalOpen(true) }
  const handleCancel = async (id: string) => {
    if (!confirm('确定要取消这个预订吗？')) return
    try { await api.post(`/bookings/${id}/cancel`); toast.success('预订已取消'); fetchData(filters) }
    catch { toast.error('操作失败') }
  }
  const handleCheckin = async (id: string) => {
    try { await api.post(`/bookings/${id}/checkin`); toast.success('已确认到客'); fetchData(filters) }
    catch (error: any) { toast.error(error.response?.data?.message || '确认到客失败') }
  }
  const handleComplete = async (id: string) => {
    try { await api.post(`/bookings/${id}/complete`); toast.success('用餐已结束'); fetchData(filters) }
    catch (error: any) { toast.error(error.response?.data?.message || '结束用餐失败') }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
      dining: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
      completed: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
      cancelled: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
    }
    const labels: Record<string, string> = { pending: '待到客', dining: '用餐中', completed: '已完成', cancelled: '已取消' }
    return <span className={`px-3 py-1 text-xs rounded-full font-medium ${styles[status] || 'bg-gray-200 text-gray-800'}`}>{labels[status] || status}</span>
  }

  if (isLoading) return <div className="flex items-center justify-center bg-white min-h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600" /></div>

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 lg:mb-6 gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">预订管理</h1>
        <button onClick={() => { setEditingBooking(null); setIsModalOpen(true) }} className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6">
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />添加预订
        </button>
      </div>

      <div className="glass-card-light p-3 sm:p-4 mb-4 lg:mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="w-full">
            <select id="filter-room" name="roomId" value={filters.roomId} onChange={handleFilterChange} className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2">
              <option value="">全部包间</option>
              {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
          </div>
          <div className="w-full">
            <input id="filter-search" type="text" name="search" value={filters.search} onChange={handleFilterChange} placeholder="搜索客户或备注" className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2" />
          </div>
          <div className="w-full">
            <select id="filter-status" name="status" value={filters.status} onChange={handleFilterChange} className="w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1.5 px-2">
              <option value="">全部状态</option>
              <option value="pending">待到客</option>
              <option value="dining">用餐中</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
          </div>
          <div ref={dateFilterWrapperRef} className="w-full relative rounded-md border-gray-300 bg-white shadow-sm focus-within:border-ocean-500 focus-within:ring-2 focus-within:ring-ocean-500 cursor-pointer" onClick={(e) => { e.stopPropagation(); if (showDatePicker) closeDatePicker(); else openDatePicker() }}>
            <div className="flex items-center gap-2 text-sm py-1.5 px-2 pointer-events-none select-none">
              <span className={filters.date ? 'text-gray-900' : 'text-gray-500'}>{filters.date || '预订日期'}</span>
              <span className="ml-auto flex-shrink-0 inline-flex items-center">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </span>
            </div>
            {showDatePicker && pickerStyle && createPortal(
              <div ref={customPickerRef} onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: pickerStyle.top, left: pickerStyle.left, width: pickerStyle.width, zIndex: 9999 }} className="select-none rounded-md bg-white border border-gray-200 shadow-lg shadow-black/10">
                <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
                  <button type="button" aria-label="上个月" onClick={(e) => { e.stopPropagation(); gotoPrevMonth() }} className="w-8 h-8 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 active:bg-gray-200"><ChevronLeft className="w-5 h-5" /></button>
                  <div className="flex items-center gap-1 text-sm text-gray-800 font-medium">
                    <select aria-label="年份" value={viewYear} onChange={(e) => setViewYear(parseInt(e.target.value, 10) || viewYear)} onClick={(e) => e.stopPropagation()} className="rounded-md border border-gray-200 bg-white py-1 pl-2 pr-1 text-sm outline-none focus:border-ocean-500 focus:ring-1 focus:ring-ocean-500">
                      {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}年</option>)}
                    </select>
                    <select aria-label="月份" value={viewMonth0} onChange={(e) => setViewMonth0(parseInt(e.target.value, 10) || 0)} onClick={(e) => e.stopPropagation()} className="rounded-md border border-gray-200 bg-white py-1 pl-2 pr-1 text-sm outline-none focus:border-ocean-500 focus:ring-1 focus:ring-ocean-500">
                      {MONTH_NAMES.map((name, i) => <option key={i} value={i}>{name}</option>)}
                    </select>
                  </div>
                  <button type="button" aria-label="下个月" onClick={(e) => { e.stopPropagation(); gotoNextMonth() }} className="w-8 h-8 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 active:bg-gray-200"><ChevronRight className="w-5 h-5" /></button>
                </div>
                <div className="grid grid-cols-7 px-3 pt-2 pb-1 gap-x-1">
                  {WEEK_LABELS.map((w, i) => <div key={w} className={`h-7 flex items-center justify-center text-xs font-medium ${i >= 5 ? 'text-rose-500' : 'text-gray-500'}`}>{w}</div>)}
                </div>
                <div className="grid grid-cols-7 px-3 pb-2 gap-x-1 gap-y-0.5">
                  {calendarCells.map((cell) => {
                    const weekday = (cell.date.getDay() + 6) % 7
                    const isWeekend = weekday >= 5
                    const selected = filters.date === cell.iso
                    return (
                      <button type="button" key={cell.iso} onClick={(e) => { e.stopPropagation(); applyDate(cell.iso) }} className={[
                        'h-9 w-full flex items-center justify-center text-sm rounded-md transition-colors',
                        selected ? 'ring-2 ring-ocean-500 bg-white text-ocean-700 font-semibold' : 'hover:bg-ocean-50',
                        !cell.inMonth ? 'text-gray-300' : isWeekend ? (selected ? 'text-ocean-700' : 'text-rose-500') : (selected ? 'text-ocean-700' : 'text-gray-700'),
                        cell.isToday && !selected ? 'ring-1 ring-gray-300' : '',
                      ].join(' ')}>{cell.date.getDate()}</button>
                    )
                  })}
                </div>
                <div className="flex items-start px-3 pb-3 pt-1 border-t border-gray-100">
                  <button type="button" onClick={(e) => { e.stopPropagation(); clearDate() }} className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-gray-300 bg-gray-50 hover:bg-gray-100 text-sm text-gray-700">清除</button>
                </div>
              </div>, document.body
            )}
            <input ref={filterDateRef} id="filter-date" type="hidden" name="date" value={filters.date} onChange={handleFilterChange} />
          </div>
        </div>
      </div>

      <div className="hidden md:block glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider"><button onClick={() => handleSortChange('createdAt')} className="inline-flex items-center">创建时间{getSortIcon('createdAt')}</button></th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider"><button onClick={() => handleSortChange('date')} className="inline-flex items-center">预订时间{getSortIcon('date')}</button></th>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{new Date(booking.createdAt).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(booking.date).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })} {booking.startTime}-{booking.endTime}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500"><span className="inline-flex items-center gap-1.5"><DoorOpen className="w-3.5 h-3.5 text-ocean-600" aria-hidden="true" />{booking.room.name}</span></td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.customer.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.customer.phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{booking.guestCount}人</td>
                  <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(booking.status)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{booking.notes || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                    <div className="flex items-center gap-2">
                      {booking.status === 'pending' && (
                        <>
                          <button onClick={() => handleCheckin(booking.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors" title="到客"><UserCheck className="w-3.5 h-3.5" />到客</button>
                          <button onClick={() => handleSendInvitation(booking)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors" title="邀请函"><InvitationIcon className="w-3.5 h-3.5" />邀请函</button>
                          <button onClick={() => handleEdit(booking)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors" title="编辑"><Edit className="w-3.5 h-3.5" />编辑</button>
                          <button onClick={() => handleCancel(booking.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors" title="取消"><XCircle className="w-3.5 h-3.5" />取消</button>
                        </>
                      )}
                      {booking.status === 'dining' && (
                        <button onClick={() => handleComplete(booking.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors" title="用餐结束"><CheckCircle className="w-3.5 h-3.5" />用餐结束</button>
                      )}
                      {booking.status === 'cancelled' && (
                        <button onClick={() => handleRebook(booking)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors" title="重新预订"><RefreshCw className="w-3.5 h-3.5" />重新预订</button>
                      )}
                      {(booking.status === 'completed' || booking.status === 'cancelled') && <span className="text-gray-400">--</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {(bookings || []).map((booking) => (
          <div key={booking.id} className="glass-card-light p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">预订时间：{new Date(booking.date).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })} {booking.startTime}-{booking.endTime}</h3>
                <p className="text-xs text-gray-500 mt-0.5">创建时间：{new Date(booking.createdAt).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}</p>
                <p className="text-xs text-gray-500 mt-0.5 inline-flex items-center gap-1.5"><DoorOpen className="w-3 h-3 text-ocean-600" aria-hidden="true" />{booking.room.name} · {booking.customer.name} · {booking.customer.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(booking.status)}
                <button onClick={() => handleSendInvitation(booking)} className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-ocean-100 text-ocean-600 hover:bg-ocean-200 transition-colors" title="邀请函"><InvitationIcon className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            <div className="space-y-1 text-xs text-gray-600 mb-3">
              <p>人数：{booking.guestCount}人</p>
              {booking.notes && <p>备注：{booking.notes}</p>}
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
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
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span>共 {total} 条，第 {page} / {totalPages} 页</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }} className="rounded-md border-gray-300 bg-white shadow-sm focus:border-ocean-500 focus:ring-ocean-500 text-sm py-1 px-2">
              <option value="5">5条/页</option>
              <option value="10">10条/页</option>
              <option value="20">20条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft className="w-4 h-4" />上一页</button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">下一页<ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      <BookingModal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setModalMode('create'); setEditingBooking(null) }} onSuccess={() => { setIsModalOpen(false); fetchData(filters) }} booking={editingBooking} mode={modalMode} />
      <InvitationPreview isOpen={!!previewBooking} onClose={() => setPreviewBooking(null)} booking={previewBooking} />
    </div>
  )
}
