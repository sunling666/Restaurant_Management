import { describe, it, expect, jest, beforeEach } from '@jest/globals'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Bookings from '../Bookings'
import api from '../../services/api'

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    patch: jest.fn(),
  },
}))

const mockRooms = [
  {
    id: '1',
    name: '777',
    capacity: 10,
  },
  {
    id: '2',
    name: '888',
    capacity: 12,
  },
]

const mockCustomers = [
  {
    id: '1',
    name: '张三',
    phone: '13800138000',
  },
  {
    id: '2',
    name: '李四',
    phone: '13900139000',
  },
]

const mockBookings = [
  {
    id: '1',
    roomId: '1',
    customerId: '1',
    date: '2024-01-01',
    startTime: '18:00',
    endTime: '20:00',
    guestCount: 4,
    status: 'pending',
    notes: '靠窗位置',
    room: { id: '1', name: '777', capacity: 10 },
    customer: { id: '1', name: '张三', phone: '13800138000' },
  },
  {
    id: '2',
    roomId: '2',
    customerId: '2',
    date: '2024-01-02',
    startTime: '19:00',
    endTime: '21:00',
    guestCount: 6,
    status: 'dining',
    notes: '',
    room: { id: '2', name: '888', capacity: 12 },
    customer: { id: '2', name: '李四', phone: '13900139000' },
  },
]

describe('Bookings', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    api.get.mockReset()
    api.post.mockReset()
    api.put.mockReset()
    api.delete.mockReset()
    api.patch.mockReset()
    window.confirm = jest.fn(() => true)
  })

  const mockApiForBookings = () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/rooms') return Promise.resolve({ data: mockRooms })
      if (url === '/customers') return Promise.resolve({ data: mockCustomers })
      if (url.includes('/bookings')) return Promise.resolve({ data: { data: mockBookings, total: 2, page: 1, pageSize: 10 } })
      return Promise.resolve({ data: { data: [], total: 0, page: 1, pageSize: 10 } })
    })
  }

  it('should render booking list with filters', async () => {
    mockApiForBookings()

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getAllByText('777').length).toBeGreaterThan(0)
    })

    expect(screen.getAllByText('888').length).toBeGreaterThan(0)
    expect(screen.getByText('13800138000')).toBeDefined()
    expect(screen.getByText('13900139000')).toBeDefined()
  })

  it('should filter bookings by room', async () => {
    mockApiForBookings()

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getAllByText('777').length).toBeGreaterThan(0)
    })

    const roomSelect = screen.getByDisplayValue('全部包间')
    await userEvent.selectOptions(roomSelect, '1')

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('roomId=1'))
    })
  })

  it('should filter bookings by status', async () => {
    mockApiForBookings()

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getAllByText('777').length).toBeGreaterThan(0)
    })

    const statusSelect = screen.getByDisplayValue('全部状态')
    await userEvent.selectOptions(statusSelect, 'pending')

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('status=pending'))
    })
  })

  it('should reset filters', async () => {
    mockApiForBookings()

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getAllByText('777').length).toBeGreaterThan(0)
    })

    const roomSelect = screen.getByDisplayValue('全部包间')
    await userEvent.selectOptions(roomSelect, '1')

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('roomId=1'))
    })

    const searchInput = screen.getByPlaceholderText('搜索客户或备注')
    await userEvent.clear(searchInput)
    await userEvent.type(searchInput, '')

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(expect.stringContaining('roomId=1'))
    })
  })

  it('should show booking notes', async () => {
    mockApiForBookings()

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getByText('靠窗位置')).toBeDefined()
    })
  })

  it('should show placeholder for empty notes', async () => {
    const bookingsWithEmptyNotes = [mockBookings[1]]
    api.get.mockImplementation((url: string) => {
      if (url === '/rooms') return Promise.resolve({ data: mockRooms })
      if (url === '/customers') return Promise.resolve({ data: mockCustomers })
      if (url.includes('/bookings')) return Promise.resolve({ data: { data: bookingsWithEmptyNotes, total: 1, page: 1, pageSize: 10 } })
      return Promise.resolve({ data: { data: [], total: 0, page: 1, pageSize: 10 } })
    })

    render(<Bookings />)

    await waitFor(() => {
      expect(screen.getByText('-')).toBeDefined()
    })
  })
})
