import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Download, Copy, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import html2canvas from 'html2canvas'
import { Booking } from '../types'

interface InvitationPreviewProps {
  isOpen: boolean
  onClose: () => void
  booking: Booking | null
}

export default function InvitationPreview({ isOpen, onClose, booking }: InvitationPreviewProps) {
  const invitationCardRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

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

  if (!isOpen || !booking) return null

  const invitationUrl = `http://localhost:3001/invitation/${booking.id}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(invitationUrl)
      setCopied(true)
      toast.success('邀请函链接已复制')
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast.error('复制失败，请手动复制')
    }
  }

  const handleSaveAsImage = async () => {
    try {
      const element = invitationCardRef.current
      if (!element) {
        toast.error('邀请函卡片未找到')
        return
      }

      toast.loading('正在生成图片...', { id: 'save-image' })

      const canvas = await html2canvas(element, {
        backgroundColor: '#000000',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        onclone: (clonedDoc) => {
          const clonedCard = clonedDoc.getElementById('invitation-card')
          if (clonedCard) {
            clonedCard.style.borderRadius = '0'
            clonedCard.style.overflow = 'visible'
          }
        },
      })

      const link = document.createElement('a')
      link.download = `邀请函-${booking.customer.name}-${booking.date}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()

      toast.success('邀请函图片已保存', { id: 'save-image' })
    } catch (error) {
      toast.error('保存图片失败', { id: 'save-image' })
    }
  }

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="glass-card w-full max-w-sm flex flex-col max-h-[90vh] relative">
        <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-lg sm:text-xl font-bold gradient-text">邀请函</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
          <div className="flex flex-col items-center">
            <div
              id="invitation-card"
              ref={invitationCardRef}
              className="w-full rounded-2xl overflow-hidden shadow-2xl"
              style={{
                aspectRatio: '9 / 16',
                maxHeight: '520px',
                backgroundImage: "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1920&q=80')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(to bottom, rgba(15,23,42,0.25), rgba(15,23,42,0.75))',
                }}
              />
              <div className="relative z-10 p-6 flex flex-col h-full text-white">
                <div className="flex justify-between items-center">
                  <div className="text-sm font-bold tracking-widest opacity-90">韩姐海鲜大排档</div>
                </div>

                <div className="mt-20 text-center">
                  <h3 className="text-3xl font-bold tracking-wide">诚邀共品</h3>
                  <p className="mt-2 text-sm opacity-85">
                    尊敬的 <strong>{booking.customer.name}</strong> 先生，欢迎光临
                  </p>
                </div>

                <div
                  className="mt-6 rounded-2xl p-4 border border-white/25 bg-white/10 backdrop-blur-md"
                >
                  <div className="flex justify-between py-2 border-b border-white/15 text-sm">
                    <span className="opacity-80">包间</span>
                    <span className="font-semibold">{booking.room.name}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-white/15 text-sm">
                    <span className="opacity-80">日期</span>
                    <span className="font-semibold">{booking.date}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-white/15 text-sm">
                    <span className="opacity-80">时间</span>
                    <span className="font-semibold">{booking.startTime} - {booking.endTime}</span>
                  </div>
                  <div className="flex justify-between py-2 text-sm">
                    <span className="opacity-80">用餐人数</span>
                    <span className="font-semibold">{booking.guestCount} 人</span>
                  </div>
                </div>

                <div className="mt-auto pt-4 text-center text-xs opacity-75">
                  <p>寻味而至，不负相遇</p>
                  <p className="mt-1">© 韩姐海鲜大排档</p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-nowrap gap-2">
              <button
                onClick={handleSaveAsImage}
                className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md bg-ocean-600 text-white text-xs hover:bg-ocean-700 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                保存为图片
              </button>
              <button
                onClick={handleCopy}
                className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md border border-gray-300 text-gray-700 text-xs hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                复制链接
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
