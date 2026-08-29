import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '../../contexts/AuthContext'
import Customers from '../Customers'
import api from '../../services/api'

jest.mock('../../services/api')
jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn(),
}))

const mockApi = api as jest.Mocked<typeof api>

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </BrowserRouter>
  )
}

describe('Customers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should render customer list with correct columns', async () => {
    const mockCustomers = [
      {
        id: '1',
        name: '张三',
        phone: '13800138000',
        createdAt: '2024-01-01T00:00:00.000Z',
        notes: '喜欢靠窗位置',
        bookingCount: 3,
      },
    ]

    mockApi.get.mockResolvedValue({ data: { data: mockCustomers, total: 1, page: 1, pageSize: 10 } })

    renderWithProviders(<Customers />)

    await waitFor(() => {
      expect(screen.getByText('客户管理')).toBeInTheDocument()
    })

    expect(screen.getByText('姓名')).toBeInTheDocument()
    expect(screen.getByText('手机号')).toBeInTheDocument()
    expect(screen.getByText('预定次数')).toBeInTheDocument()
    expect(screen.getByText('注册时间')).toBeInTheDocument()
    expect(screen.getByText('备注')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getAllByText('张三').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('13800138000')).toBeInTheDocument()
      expect(screen.getByText('3')).toBeInTheDocument()
      expect(screen.getByText('喜欢靠窗位置')).toBeInTheDocument()
    })
  })

  it('should show empty state when no customers', async () => {
    mockApi.get.mockResolvedValue({ data: { data: [], total: 0, page: 1, pageSize: 10 } })

    renderWithProviders(<Customers />)

    await waitFor(() => {
      expect(screen.queryByText('张三')).not.toBeInTheDocument()
    })
  })

  it('should open add customer modal when clicking add button', async () => {
    mockApi.get.mockResolvedValue({ data: [] })

    renderWithProviders(<Customers />)

    await waitFor(() => {
      expect(screen.getByText('添加客户', { selector: 'button' })).toBeInTheDocument()
    })

    const addButton = screen.getByText('添加客户', { selector: 'button' })
    await userEvent.click(addButton)

    expect(screen.getByText('添加客户', { selector: 'h2' })).toBeInTheDocument()
    expect(screen.getByLabelText('姓名')).toBeInTheDocument()
    expect(screen.getByLabelText('手机号')).toBeInTheDocument()
    expect(screen.getByLabelText('备注')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('记录客户用餐喜好口味等信息')).toBeInTheDocument()
  })

  it('should have phone validation', async () => {
    mockApi.get.mockResolvedValue({ data: { data: [], total: 0, page: 1, pageSize: 10 } })

    renderWithProviders(<Customers />)

    await waitFor(() => {
      expect(screen.getByText('添加客户', { selector: 'button' })).toBeInTheDocument()
    })

    const addButton = screen.getByText('添加客户', { selector: 'button' })
    await userEvent.click(addButton)

    const phoneInput = screen.getByLabelText('手机号')
    const submitButton = screen.getByText('确定')

    await userEvent.type(phoneInput, '123')
    await userEvent.click(submitButton)

    expect(screen.getByText('请输入有效的11位手机号')).toBeInTheDocument()
  })

  it('should show loading state', async () => {
    mockApi.get.mockImplementation(() => new Promise(() => {}))

    renderWithProviders(<Customers />)

    expect(screen.getByText('', { selector: '.animate-spin' })).toBeInTheDocument()
  })
})
