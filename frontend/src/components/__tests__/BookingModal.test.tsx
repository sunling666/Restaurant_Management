import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import BookingModal from '../BookingModal'

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<BrowserRouter>{ui}</BrowserRouter>)
}

describe('BookingModal', () => {
  const mockOnClose = jest.fn()
  const mockOnSuccess = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should render when open', () => {
    renderWithRouter(
      <BookingModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
    )
    expect(screen.getByText('添加预定')).toBeInTheDocument()
  })

  it('should not render when closed', () => {
    renderWithRouter(
      <BookingModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />
    )
    expect(screen.queryByText('添加预定')).not.toBeInTheDocument()
  })

  it('should call onClose when cancel button is clicked', async () => {
    renderWithRouter(
      <BookingModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
    )
    const cancelButton = screen.getByText('取消')
    await userEvent.click(cancelButton)
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  it('should have required form fields', () => {
    renderWithRouter(
      <BookingModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
    )
    expect(screen.getByLabelText('客户姓名')).toBeInTheDocument()
    expect(screen.getByLabelText('手机号')).toBeInTheDocument()
    expect(screen.getByLabelText('用餐人数')).toBeInTheDocument()
    expect(screen.getByLabelText('预定日期')).toBeInTheDocument()
    expect(screen.getByLabelText('开始时间')).toBeInTheDocument()
    expect(screen.getByLabelText('结束时间')).toBeInTheDocument()
  })

  it('should show edit title when booking is provided', () => {
    renderWithRouter(
      <BookingModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        booking={{
        id: '1',
        roomId: 'room-1',
        customerId: 'customer-1',
        date: '2026-08-28',
        startTime: '18:00',
        endTime: '20:00',
        guestCount: 4,
        status: 'pending',
        notes: 'Test notes',
        createdAt: new Date().toISOString(),
        room: { id: 'room-1', name: 'Room 1', capacity: 4, type: 'small' },
        customer: { id: 'customer-1', name: 'Test Customer', phone: '13800138000', email: 'test@example.com' }
      }}
      />
    )
    expect(screen.getByText('编辑预定')).toBeInTheDocument()
  })
})
