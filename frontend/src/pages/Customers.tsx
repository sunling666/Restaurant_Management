import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Edit, Trash2, X, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

interface Customer {
  id: string
  name: string
  phone: string
  createdAt: string
  notes?: string
  bookingCount?: number
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    notes: '',
  })
  const [phoneError, setPhoneError] = useState('')

  useEffect(() => {
    fetchCustomers()
  }, [page, pageSize])

  const totalPages = Math.ceil(total / pageSize)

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
    setFormData({ ...formData, phone: value })
    const error = validatePhone(value)
    setPhoneError(error)
  }

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers', { params: { page, pageSize } })
      setCustomers(response.data.data)
      setTotal(response.data.total)
    } catch (error) {
      toast.error('获取客户列表失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const phoneValidationError = validatePhone(formData.phone)
    if (phoneValidationError) {
      setPhoneError(phoneValidationError)
      return
    }

    try {
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer.id}`, formData)
        toast.success('客户信息更新成功')
      } else {
        await api.post('/customers', formData)
        toast.success('客户添加成功')
      }
      setIsModalOpen(false)
      setEditingCustomer(null)
      setFormData({ name: '', phone: '', notes: '' })
      setPhoneError('')
      fetchCustomers()
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败')
    }
  }

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer)
    setFormData({
      name: customer.name,
      phone: customer.phone,
      notes: customer.notes || '',
    })
    setPhoneError('')
    setIsModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个客户吗？')) return
    try {
      await api.delete(`/customers/${id}`)
      toast.success('客户删除成功')
      fetchCustomers()
    } catch (error) {
      toast.error('删除失败')
    }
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
        <h1 className="text-2xl lg:text-3xl font-bold gradient-text">客户管理</h1>
        <button
          onClick={() => { setEditingCustomer(null); setFormData({ name: '', phone: '', notes: '' }); setPhoneError(''); setIsModalOpen(true) }}
          className="btn-primary flex items-center text-sm lg:text-base py-2 lg:py-3 px-4 lg:px-6"
        >
          <Plus className="w-4 h-4 lg:w-5 lg:h-5 mr-1 lg:mr-2" />
          添加客户
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block glass-card-light overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-ocean-50 to-ocean-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">姓名</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">手机号</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">预定次数</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">注册时间</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">备注</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(customers || []).map((customer) => (
                <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {customer.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {customer.phone}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {customer.bookingCount ?? 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(customer.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {customer.notes || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-left text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(customer)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"
                        title="编辑"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        编辑
                      </button>
                      <button
                        onClick={() => handleDelete(customer.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {(customers || []).map((customer) => (
          <div key={customer.id} className="glass-card-light p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-base">{customer.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">注册于 {new Date(customer.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="space-y-1 text-xs text-gray-600 mb-3">
              <p>手机号：{customer.phone}</p>
              <p>预定次数：{customer.bookingCount ?? 0}</p>
              <p>备注：{customer.notes || '-'}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <button
                onClick={() => handleEdit(customer)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-ocean-500 text-white text-xs hover:bg-ocean-600 transition-colors"
                title="编辑"
              >
                <Edit className="w-3.5 h-3.5" />
                编辑
              </button>
              <button
                onClick={() => handleDelete(customer.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-ocean-800 text-white text-xs hover:bg-ocean-900 transition-colors"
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
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="glass-card w-full max-w-md flex flex-col max-h-[90vh] relative">
            <div className="flex justify-between items-center p-3 sm:p-4 border-b border-gray-200">
              <h2 className="text-lg sm:text-xl font-bold gradient-text">{editingCustomer ? '编辑客户' : '添加客户'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 hide-scrollbar">
              <form id="customer-form" onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label htmlFor="customer-name" className="block text-xs font-medium text-gray-700 mb-1">姓名</label>
                  <input
                    id="customer-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="customer-phone" className="block text-xs font-medium text-gray-700 mb-1">手机号</label>
                  <input
                    id="customer-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className={`input-field ${phoneError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
                  />
                  {phoneError && (
                    <p className="mt-1 text-xs text-red-600">{phoneError}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="customer-notes" className="block text-xs font-medium text-gray-700 mb-1">备注</label>
                  <textarea
                    id="customer-notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="input-field"
                    rows={3}
                    placeholder="记录客户用餐喜好口味等信息"
                  />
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
                form="customer-form"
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
