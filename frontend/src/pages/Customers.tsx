import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, ChevronLeft, ChevronRight, Search, User } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Customer } from '../types'

export default function Customers() {
  const [items, setItems] = useState<Customer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' })
  const [phoneErr, setPhoneErr] = useState('')
  const totalPages = Math.ceil(total / pageSize)

  const fetchList = async () => {
    try {
      const r = await api.get(`/customers?page=${page}&pageSize=${pageSize}`)
      setItems(r.data.data); setTotal(r.data.total)
    } catch { toast.error('获取客户列表失败') } finally { setLoading(false) }
  }
  useEffect(() => { fetchList() }, [page, pageSize])

  const openAdd = () => { setEditing(null); setForm({ name: '', phone: '', email: '', notes: '' }); setPhoneErr(''); setModalOpen(true) }
  const openEdit = (c: Customer) => { setEditing(c); setForm({ name: c.name, phone: c.phone, email: c.email || '', notes: c.notes || '' }); setPhoneErr(''); setModalOpen(true) }
  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该客户吗？')) return
    try { await api.delete(`/customers/${id}`); toast.success('已删除'); fetchList() }
    catch (e: any) { toast.error(e?.response?.data?.message || '删除失败') }
  }
  const validatePhone = (p: string) => { const ok = /^1[3-9]\d{9}$/.test(p); setPhoneErr(p && !ok ? '请输入有效的11位手机号' : ''); return ok }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validatePhone(form.phone)) return toast.error(phoneErr || '手机号不合法')
    const payload = { ...form, email: form.email || null, notes: form.notes || null }
    try {
      if (editing) { await api.put(`/customers/${editing.id}`, payload); toast.success('更新成功') }
      else { await api.post('/customers', payload); toast.success('创建成功') }
      setModalOpen(false); fetchList()
    } catch (e: any) { toast.error(e?.response?.data?.message || '保存失败') }
  }

  const matches = q.trim() ? items.filter((c) => c.name.includes(q.trim()) || c.phone.includes(q.trim())) : items

  if (loading) return <div className="flex items-center justify-center bg-white min-h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ocean-600" /></div>

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">客户管理</h1>
        <button onClick={openAdd} className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"><Plus className="w-4 h-4 mr-1 lg:mr-2" />添加客户</button>
      </div>

      <div className="glass-card-light p-3 sm:p-4 mb-3">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索客户姓名/手机号" className="input-field pl-9" />
        </div>
      </div>

      <div className="glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">客户</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">手机号</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">邮箱</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">预订次数</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">备注</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {matches.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <span className="inline-flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-ocean-600" />{c.name}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{c.phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{c.email || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{c.bookingCount ?? 0}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{c.notes || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(c)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"><Edit2 className="w-3.5 h-3.5" />编辑</button>
                      <button onClick={() => handleDelete(c.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"><Trash2 className="w-3.5 h-3.5" />删除</button>
                    </div>
                  </td>
                </tr>
              ))}
              {matches.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">暂无客户</td></tr>}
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
            <h2 className="text-lg font-bold gradient-text mb-4">{editing ? '编辑客户' : '添加客户'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">客户姓名</label><input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="请输入姓名" /></div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">手机号</label>
                <input required maxLength={11} className={`input-field ${phoneErr ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`} value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); validatePhone(e.target.value) }} placeholder="请输入手机号" />
                {phoneErr && <p className="mt-1 text-xs text-red-600">{phoneErr}</p>}
              </div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">邮箱（可选）</label><input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="邮箱" /></div>
              <div><label className="block text-xs font-semibold text-gray-800 mb-1">备注</label><textarea className="input-field" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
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
