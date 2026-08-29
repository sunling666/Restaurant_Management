import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Edit, Trash2, X, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

interface Room {
  id: string
  name: string
  type: string
  capacity: number
  description: string
  isAvailable: boolean
}

const ROOM_TYPES = [
  { value: 'small', label: '小包' },
  { value: 'medium', label: '中包' },
  { value: 'large', label: '大包' },
]

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    type: 'medium',
    capacity: '',
    description: '',
    isAvailable: true,
  })

  useEffect(() => {
    fetchRooms()
  }, [page, pageSize])

  const totalPages = Math.ceil(total / pageSize)

  const fetchRooms = async () => {
    try {
      const response = await api.get('/rooms', { params: { page, pageSize } })
      setRooms(response.data.data)
      setTotal(response.data.total)
    } catch (error) {
      toast.error('获取包间列表失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingRoom) {
        await api.put(`/rooms/${editingRoom.id}`, formData)
        toast.success('包间更新成功')
      } else {
        await api.post('/rooms', formData)
        toast.success('包间创建成功')
      }
      setIsModalOpen(false)
      setEditingRoom(null)
      setFormData({ name: '', type: 'medium', capacity: '', description: '', isAvailable: true })
      fetchRooms()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleEdit = (room: Room) => {
    setEditingRoom(room)
    setFormData({
      name: room.name,
      type: room.type,
      capacity: room.capacity.toString(),
      description: room.description,
      isAvailable: room.isAvailable,
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    const room = rooms.find((r) => r.id === id)
    if (!room) return

    const hasBooking = window.confirm(
      `确定要删除包间「${room.name}」吗？\n该包间存在预定数据，删除后将一并删除相关预定记录。`
    )
    if (!hasBooking) return

    try {
      await api.delete(`/rooms/${id}`)
      toast.success('包间删除成功')
      fetchRooms()
    } catch (error) {
      toast.error('删除失败')
    }
  }

  const openModal = () => {
    setEditingRoom(null)
    setFormData({ name: '', type: 'medium', capacity: '', description: '', isAvailable: true })
    setIsModalOpen(true)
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
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">包间管理</h1>
        <button
          onClick={openModal}
          className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"
        >
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          添加包间
        </button>
      </div>

      {/* Card grid for all screen sizes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {(rooms || []).map((room) => (
          <div key={room.id} className="glass-card-light p-4 lg:p-5 flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">{room.name}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {ROOM_TYPES.find(t => t.value === room.type)?.label || room.type} · {room.capacity}人
                </p>
              </div>
              <span
                className={`px-2.5 py-1 text-xs rounded-full font-medium ${
                  room.isAvailable
                    ? 'bg-gradient-to-r from-ocean-400 to-teal-500 text-white'
                    : 'bg-gradient-to-r from-red-400 to-rose-500 text-white'
                }`}
              >
                {room.isAvailable ? '可用' : '不可用'}
              </span>
            </div>

            <div className="flex-1 mb-4">
              <p className="text-xs text-gray-600 line-clamp-2">{room.description || '暂无描述'}</p>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-gray-100 justify-end">
              <button
                onClick={() => handleEdit(room)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"
                title="编辑"
              >
                <Edit className="w-3.5 h-3.5" />
                编辑
              </button>
              <button
                data-testid="delete-room-btn"
                onClick={() => handleDelete(room.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"
                title="删除"
              >
                <Trash2 className="w-3.5 h-3.5" />
                删除
              </button>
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

      {isModalOpen && createPortal(
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" data-testid="room-modal">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="glass-card w-full max-w-md flex flex-col max-h-[90vh] relative">
            <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
              <h2 className="text-lg sm:text-xl font-bold gradient-text">
                {editingRoom ? '编辑包间' : '添加包间'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
              <form id="room-form" onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1" htmlFor="room-name">包间名称</label>
                  <input
                    id="room-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1" htmlFor="room-type">包间类型</label>
                  <select
                    id="room-type"
                    required
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="input-field"
                  >
                    {ROOM_TYPES.map((roomType) => (
                      <option key={roomType.value} value={roomType.value}>
                        {roomType.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1" htmlFor="room-capacity">容量（人）</label>
                  <input
                    id="room-capacity"
                    type="number"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1" htmlFor="room-description">描述</label>
                  <textarea
                    id="room-description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input-field"
                    rows={3}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-700">可用</label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isAvailable: !formData.isAvailable })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      formData.isAvailable ? 'bg-ocean-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.isAvailable ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </form>
            </div>

            <div className="flex flex-row space-x-2 sm:justify-end p-2.5 sm:p-3 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-xs sm:text-sm"
              >
                <X className="w-3.5 h-3.5" />
                取消
              </button>
              <button
                type="submit"
                form="room-form"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-ocean-600 text-white hover:bg-ocean-700 transition-colors text-xs sm:text-sm"
              >
                <Check className="w-3.5 h-3.5" />
                确定
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
