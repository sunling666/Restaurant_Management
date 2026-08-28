import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, X } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

interface Room {
  id: string
  name: string
  capacity: number
  description: string
  isAvailable: boolean
}

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    capacity: '',
    description: '',
    isAvailable: true,
  })

  useEffect(() => {
    fetchRooms()
  }, [])

  const fetchRooms = async () => {
    try {
      const response = await api.get('/rooms')
      setRooms(response.data)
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
      setFormData({ name: '', capacity: '', description: '', isAvailable: true })
      fetchRooms()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleEdit = (room: Room) => {
    setEditingRoom(room)
    setFormData({
      name: room.name,
      capacity: room.capacity.toString(),
      description: room.description,
      isAvailable: room.isAvailable,
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个包间吗？')) return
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
    setFormData({ name: '', capacity: '', description: '', isAvailable: true })
    setIsModalOpen(true)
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
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">包间管理</h1>
        <button
          onClick={openModal}
          className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"
        >
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          添加包间
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-teal-50 to-ocean-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">名称</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">容量</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">描述</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">状态</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rooms.map((room) => (
                <tr key={room.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {room.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {room.capacity}人
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {room.description || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${
                        room.isAvailable
                          ? 'bg-gradient-to-r from-ocean-400 to-teal-500 text-white'
                          : 'bg-gradient-to-r from-red-400 to-rose-500 text-white'
                      }`}
                    >
                      {room.isAvailable ? '可用' : '不可用'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleEdit(room)}
                      className="text-ocean-600 hover:text-ocean-900 mr-4 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(room.id)}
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
        {rooms.map((room) => (
          <div key={room.id} className="glass-card-light p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">{room.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{room.capacity}人</p>
              </div>
              <span
                className={`px-2 py-1 text-xs rounded-full font-medium ${
                  room.isAvailable
                    ? 'bg-gradient-to-r from-ocean-400 to-teal-500 text-white'
                    : 'bg-gradient-to-r from-red-400 to-rose-500 text-white'
                }`}
              >
                {room.isAvailable ? '可用' : '不可用'}
              </span>
            </div>
            <div className="space-y-1 text-xs text-gray-600 mb-3">
              <p>{room.description || '暂无描述'}</p>
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={() => handleEdit(room)}
                className="text-ocean-600 hover:text-ocean-900 transition-colors"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(room.id)}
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
              <h2 className="text-2xl font-bold gradient-text">
                {editingRoom ? '编辑包间' : '添加包间'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">包间名称</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">容量（人）</label>
                <input
                  type="number"
                  required
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={3}
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">可用</label>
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