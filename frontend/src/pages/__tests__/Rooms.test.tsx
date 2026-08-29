import { describe, it, expect, jest, beforeEach } from '@jest/globals'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Rooms from '../Rooms'
import api from '../../services/api'

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}))

const mockRooms = [
  {
    id: '1',
    name: 'Room A',
    type: 'small',
    capacity: 4,
    description: 'Small room',
    isAvailable: true,
  },
  {
    id: '2',
    name: 'Room B',
    type: 'large',
    capacity: 20,
    description: 'Large room',
    isAvailable: false,
  },
]

describe('Rooms', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    api.get.mockReset()
    api.post.mockReset()
    api.put.mockReset()
    api.delete.mockReset()
    window.confirm = jest.fn(() => true)
  })

  it('should render room list', async () => {
    api.get.mockResolvedValue({ data: { data: mockRooms, total: 2, page: 1, pageSize: 10 } })

    render(<Rooms />)

    await waitFor(() => {
      const items = screen.getAllByText('Room A')
      expect(items.length).toBeGreaterThan(0)
    })

    expect(screen.getAllByText('Room B').length).toBeGreaterThan(0)
  })

  it('should open add room modal', async () => {
    api.get.mockResolvedValue({ data: { data: [], total: 0, page: 1, pageSize: 10 } })

    render(<Rooms />)

    await waitFor(() => {
      expect(screen.getByText('添加包间')).toBeDefined()
    })

    const addButton = screen.getByText('添加包间')
    await userEvent.click(addButton)

    const modal = screen.getByTestId('room-modal')
    expect(modal).toBeDefined()
    expect(within(modal).getByLabelText('包间名称')).toBeDefined()
    expect(within(modal).getByLabelText('包间类型')).toBeDefined()
    expect(within(modal).getByLabelText('容量（人）')).toBeDefined()
  })

  it('should create a room', async () => {
    api.get.mockResolvedValue({ data: { data: [], total: 0, page: 1, pageSize: 10 } })
    api.post.mockResolvedValue({ data: { ...mockRooms[0], id: '3' } })

    render(<Rooms />)

    await waitFor(() => {
      expect(screen.getByText('添加包间')).toBeDefined()
    })

    await userEvent.click(screen.getByText('添加包间'))

    const modal = screen.getByTestId('room-modal')
    await userEvent.type(within(modal).getByLabelText('包间名称'), 'New Room')
    await userEvent.selectOptions(within(modal).getByLabelText('包间类型'), 'small')
    await userEvent.type(within(modal).getByLabelText('容量（人）'), '4')
    await userEvent.type(within(modal).getByLabelText('描述'), 'New description')

    await userEvent.click(within(modal).getByText('确定'))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/rooms', {
        name: 'New Room',
        type: 'small',
        capacity: '4',
        description: 'New description',
        isAvailable: true,
      })
    })
  })

  it('should edit a room', async () => {
    api.get.mockResolvedValue({ data: { data: mockRooms, total: 2, page: 1, pageSize: 10 } })
    api.put.mockResolvedValue({ data: { ...mockRooms[0], name: 'Updated Room' } })

    render(<Rooms />)

    await waitFor(() => {
      expect(screen.getAllByText('Room A').length).toBeGreaterThan(0)
    })

    const editButtons = screen.getAllByRole('button', { name: '编辑' })
    await userEvent.click(editButtons[0])

    await waitFor(() => {
      expect(screen.getByText('编辑包间')).toBeDefined()
    })
  })

  it('should delete a room', async () => {
    api.get.mockResolvedValue({ data: { data: mockRooms, total: 2, page: 1, pageSize: 10 } })
    api.delete.mockResolvedValue({})

    render(<Rooms />)

    await waitFor(() => {
      expect(screen.getAllByText('Room A').length).toBeGreaterThan(0)
    })

    const deleteButtons = screen.getAllByTestId('delete-room-btn')
    await userEvent.click(deleteButtons[0])

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalled()
    })
  })

  it('should have centered modal', async () => {
    api.get.mockResolvedValue({ data: { data: [], total: 0, page: 1, pageSize: 10 } })

    render(<Rooms />)

    await waitFor(() => {
      expect(screen.getByText('添加包间')).toBeDefined()
    })

    await userEvent.click(screen.getByText('添加包间'))

    const modal = screen.getByTestId('room-modal')
    expect(modal).toBeDefined()
    expect(modal.className).toContain('fixed')
    expect(modal.className).toContain('inset-0')
    expect(modal.className).toContain('items-center')
    expect(modal.className).toContain('justify-center')
  })
})
