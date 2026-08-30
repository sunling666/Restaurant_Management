import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Download, Copy, Check, DoorOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import html2canvas from 'html2canvas'
import { Booking } from '../types'

interface Props { isOpen: boolean; onClose: () => void; booking: Booking | null }

export default function InvitationPreview({ isOpen, onClose, booking }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { document.body.style.overflow = isOpen ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [isOpen])
  if (!isOpen || !booking) return null
  const invitationUrl = (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.host}` : '') + `/invitation/${booking.id}`

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(invitationUrl); setCopied(true); toast.success('邀请函链接已复制'); setTimeout(() => setCopied(false), 2000) }
    catch { toast.error('复制失败，请手动复制') }
  }
  const handleSaveImage = async () => {
    const el = ref.current; if (!el) return
    toast.loading('正在生成图片...', { id: 'inv' })
    try {
      const canvas = await html2canvas(el, { backgroundColor: '#0f172a', scale: 2, useCORS: true, allowTaint: true })
      const a = document.createElement('a')
      a.download = `邀请函-${booking.customer.name}-${booking.date}.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
      toast.success('邀请函图片已保存', { id: 'inv' })
    } catch { toast.error('保存图片失败', { id: 'inv' }) }
  }

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-card w-full max-w-sm flex flex-col max-h-[90vh] relative">
        <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold gradient-text">邀请函</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><X className="w-4 h-4 sm:w-5 sm:h-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
          <div className="flex flex-col items-center">
            <div id="invitation-card" ref={ref} className="w-full rounded-2xl overflow-hidden shadow-2xl" style={{ aspectRatio: '9 / 16', maxHeight: '540px', backgroundImage: "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1920&q=80')", backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
              <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,0.25), rgba(15,23,42,0.75))' }} />
              <div className="relative z-10 p-6 flex flex-col h-full text-white">
                <div className="flex justify-between items-center"><div className="text-sm font-bold tracking-widest opacity-90">韩姐海鲜大排档</div></div>
                <div className="mt-20 text-center">
                  <h3 className="text-3xl font-bold tracking-wide">诚邀共品</h3>
                  <p className="mt-2 text-sm opacity-85">尊敬的 <strong>{booking.customer.name}</strong> 先生，欢迎光临</p>
                </div>
                <div className="mt-6 rounded-xl border border-white/20 bg-white/10 backdrop-blur p-4 space-y-2 text-sm">
                  <div className="flex justify-between"><span className="opacity-80">餐厅</span><span className="font-semibold">韩姐海鲜大排档</span></div>
                  <div className="flex justify-between"><span className="opacity-80">包间</span><span className="font-semibold inline-flex items-center gap-1"><DoorOpen className="w-3.5 h-3.5" />{booking.room.name}</span></div>
                  <div className="flex justify-between"><span className="opacity-80">日期</span><span className="font-semibold">{booking.date}</span></div>
                  <div className="flex justify-between"><span className="opacity-80">时间</span><span className="font-semibold">{booking.startTime} - {booking.endTime}</span></div>
                  <div className="flex justify-between"><span className="opacity-80">人数</span><span className="font-semibold">{booking.guestCount} 人</span></div>
                </div>
                <div className="mt-auto pt-4 text-center text-[11px] opacity-80 leading-relaxed">
                  <p>寻味而至，不负相遇</p>
                  <p className="mt-1 break-all">链接: {invitationUrl}</p>
                </div>
              </div>
            </div>
            <div className="w-full mt-4 flex items-center gap-2">
              <button onClick={handleCopy} className="flex-1 btn-primary py-2 text-sm"><span className="inline-flex items-center justify-center gap-1.5">{copied ? <><Check className="w-4 h-4" />已复制</> : <><Copy className="w-4 h-4" />复制链接</>}</span></button>
              <button onClick={handleSaveImage} className="flex-1 py-2 px-3 rounded-lg text-sm border border-ocean-300 bg-ocean-50 text-ocean-700 hover:bg-ocean-100 transition-colors inline-flex items-center justify-center gap-1.5"><Download className="w-4 h-4" />保存图片</button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
