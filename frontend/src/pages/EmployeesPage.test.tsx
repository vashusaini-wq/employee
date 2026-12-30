import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EmployeesPage } from './EmployeesPage'

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

const departments = [
  { id: 1, name: 'Engineering', createdAt: '', updatedAt: '' },
  { id: 2, name: 'Sales', createdAt: '', updatedAt: '' },
]

const employees = [
  {
    id: 10,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    departmentId: 1,
    departmentName: 'Engineering',
    createdAt: '',
    updatedAt: '',
  },
]

describe('EmployeesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('lists employees with their department', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url === '/api/departments') return jsonResponse(departments)
        if (url.startsWith('/api/employees')) {
          return jsonResponse({ content: employees, totalElements: 1, totalPages: 1, number: 0, size: 20 })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }),
    )

    render(<EmployeesPage />)

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    const row = screen.getByText('Ada Lovelace').closest('tr')!
    expect(within(row).getByRole('combobox')).toHaveValue('1')
  })

  it('reassigns an employee to a different department', async () => {
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/departments') return jsonResponse(departments)
      if (url === '/api/employees/10/department' && init?.method === 'PATCH') {
        return jsonResponse({ ...employees[0], departmentId: 2, departmentName: 'Sales' })
      }
      if (url.startsWith('/api/employees')) {
        return jsonResponse({ content: employees, totalElements: 1, totalPages: 1, number: 0, size: 20 })
      }
      throw new Error(`unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    render(<EmployeesPage />)

    await screen.findByText('Ada Lovelace')
    await user.selectOptions(screen.getByLabelText('Reassign department for Ada Lovelace'), '2')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/employees/10/department',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ departmentId: 2 }) }),
    )
  })

  it('filters employees by department', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/departments') return jsonResponse(departments)
      if (url.startsWith('/api/employees')) {
        return jsonResponse({ content: employees, totalElements: 1, totalPages: 1, number: 0, size: 20 })
      }
      throw new Error(`unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    render(<EmployeesPage />)

    await screen.findByText('Ada Lovelace')
    await user.selectOptions(screen.getByLabelText('Filter by department'), '2')

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/employees?departmentId=2'),
      expect.anything(),
    )
  })
})
