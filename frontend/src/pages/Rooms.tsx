import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, DoorOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Room } from '../types'

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [form, setForm] = useState({ name: '', type: 'medium' as 'small' | 'medium' | 'large', capacity: 6, description: '', isAvailable: true })

  const totalPages = Math.ceil(total / pageSize)
  const fetchRooms = async () => {
    try {
      const r = await api.get(`/rooms?page=${page}&pageSize=${pageSize}`)
      setRooms(r.data.data); setTotal(r.data.total)
    } catch { toast.error('获取包间列表失败') } finally { setLoading(false) }
  }
  useEffect(() => { fetchRooms() }, [page, pageSize])

  const openAdd = () => { setEditing(null); setForm({ name: '', type: 'medium', capacity: 6, description: '', isAvailable: true }); setModalOpen(true) }
  const openEdit = (room: Room) => {
    setEditing(room)
    setForm({ name: room.name, type: room.type, capacity: room.capacity, description: room.description || '', isAvailable: room.isAvailable })
    setModalOpen(true)
  }
  const handleDelete = async (id: string) => {
    if (!confirm('删除包间会同步删除其下的预订，确定吗？')) return
    try { await api.delete(`/rooms/${id}`); toast.success('已删除'); fetchRooms() }
    catch (e: any) { toast.error(e?.response?.data?.message || '删除失败') }
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) { await api.put(`/rooms/${editing.id}`, form); toast.success('更新成功') }
      else { await api.post('/rooms', form); toast.success('创建成功') }
      setModalOpen(false); fetchRooms()
    } catch (e: any) { toast.error(e?.response?.data?.message || '保存失败') }
  }

  if (loading) return <div className="flex items-center justify-center bg-white min-h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600" /></div>

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">包间管理</h1>
        <button onClick={openAdd} className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"><Plus className="w-4 h-4 mr-1 lg:mr-2" />添加包间</button>
      </div>

      <div className="glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">包间名称</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">类型</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">人数</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">状态</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">备注</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rooms.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <span className="inline-flex items-center gap-1.5"><DoorOpen className="w-3.5 h-3.5 text-ocean-600" />{r.name}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{r.type === 'small' ? '小包' : r.type === 'medium' ? '中包' : '大包'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{r.capacity}人</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs rounded-full font-medium ${r.isAvailable ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white' : 'bg-gradient-to-r from-gray-500 to-gray-600 text-white'}`}>{r.isAvailable ? '可用' : '停用'}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{r.description || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(r)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"><Edit2 className="w-3.5 h-3.5" />编辑</button>
                      <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"><Trash2 className="w-3.5 h-3.5" />删除</button>
                    </div>
                  </td>
                </tr>
              ))}
              {rooms.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">暂无包间</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span>共 {total} 条，第 {page} / {totalPages} 页</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }} className="rounded-md border-gray-300 bg-white shadow-sm text-sm py-1 px-2">
              <option value="5">5条/页</option><option value="10">10条/页</option><option value="20">20条/页</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"><ChevronLeft className="w-4 h-4" />上一页</button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">下一页<ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="glass-card w-full max-w-md relative p-6">
            <h2 className="text-lg font-bold gradient-text mb-4">{editing ? '编辑包间' : '添加包间'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">包间名称</label><input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="如 888" /></div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">类型</label>
                <select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>
                  <option value="small">小包</option><option value="medium">中包</option><option value="large">大包</option>
                </select>
              </div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">可容人数</label><input type="number" required min={1} className="input-field" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || 1 })} /></div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">描述/备注</label><textarea className="input-field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="inline-flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /><span className="font-semibold">可用</span></label></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm">取消</button>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">确定</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
