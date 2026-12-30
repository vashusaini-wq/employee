import type { ApiError, Department, Employee, Page } from './types'

export class HttpError extends Error {
  status: number
  fieldErrors?: Record<string, string>

  constructor(apiError: ApiError) {
    super(apiError.message)
    this.status = apiError.status
    this.fieldErrors = apiError.fieldErrors
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.ok) {
    const body: ApiError = await response.json()
    throw new HttpError(body)
  }

  return response.json()
}

export const departmentsApi = {
  list: () => request<Department[]>('/departments'),
  create: (name: string) =>
    request<Department>('/departments', { method: 'POST', body: JSON.stringify({ name }) }),
  rename: (id: number, name: string) =>
    request<Department>(`/departments/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  remove: (id: number) => request<void>(`/departments/${id}`, { method: 'DELETE' }),
}

export const employeesApi = {
  list: (params: { departmentId?: number; page?: number; size?: number } = {}) => {
    const query = new URLSearchParams()
    if (params.departmentId !== undefined) query.set('departmentId', String(params.departmentId))
    query.set('page', String(params.page ?? 0))
    query.set('size', String(params.size ?? 20))
    return request<Page<Employee>>(`/employees?${query.toString()}`)
  },
  create: (input: { name: string; email: string; departmentId: number }) =>
    request<Employee>('/employees', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: number, input: { name: string; email: string; departmentId: number }) =>
    request<Employee>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  assignDepartment: (id: number, departmentId: number) =>
    request<Employee>(`/employees/${id}/department`, {
      method: 'PATCH',
      body: JSON.stringify({ departmentId }),
    }),
  remove: (id: number) => request<void>(`/employees/${id}`, { method: 'DELETE' }),
}
