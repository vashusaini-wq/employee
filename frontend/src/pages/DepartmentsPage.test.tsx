import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DepartmentsPage } from './DepartmentsPage'

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('DepartmentsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('lists departments with their headcount', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url === '/api/departments') {
          return jsonResponse([
            { id: 1, name: 'Engineering', createdAt: '', updatedAt: '' },
            { id: 2, name: 'Sales', createdAt: '', updatedAt: '' },
          ])
        }
        if (url.startsWith('/api/employees?departmentId=1')) {
          return jsonResponse({ content: [], totalElements: 3, totalPages: 1, number: 0, size: 1 })
        }
        if (url.startsWith('/api/employees?departmentId=2')) {
          return jsonResponse({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 1 })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }),
    )

    render(<DepartmentsPage />)

    expect(await screen.findByText('Engineering')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument())
    expect(screen.getByText('Sales').closest('tr')).toHaveTextContent('0')
  })

  it('creates a new department', async () => {
    let created = false
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/departments' && init?.method === 'POST') {
        created = true
        return jsonResponse({ id: 3, name: 'Marketing', createdAt: '', updatedAt: '' }, 201)
      }
      if (url === '/api/departments') {
        return jsonResponse(created ? [{ id: 3, name: 'Marketing', createdAt: '', updatedAt: '' }] : [])
      }
      if (url.startsWith('/api/employees?departmentId=3')) {
        return jsonResponse({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 1 })
      }
      throw new Error(`unexpected fetch: ${url}`)
    })
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    render(<DepartmentsPage />)

    await screen.findByText('No departments yet.')
    await user.type(screen.getByLabelText('New department name'), 'Marketing')
    await user.click(screen.getByText('Add department'))

    expect(await screen.findByText('Marketing')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/departments',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'Marketing' }) }),
    )
  })

  it('shows an error message when creation fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (url === '/api/departments' && init?.method === 'POST') {
          return jsonResponse(
            { status: 409, error: 'Conflict', message: 'Department name already exists' },
            409,
          )
        }
        return jsonResponse([])
      }),
    )

    const user = userEvent.setup()
    render(<DepartmentsPage />)

    await screen.findByText('No departments yet.')
    await user.type(screen.getByLabelText('New department name'), 'Sales')
    await user.click(screen.getByText('Add department'))

    expect(await screen.findByText('Department name already exists')).toBeInTheDocument()
  })
})
