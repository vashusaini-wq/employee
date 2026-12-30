export interface Department {
  id: number
  name: string
  createdAt: string
  updatedAt: string
}

export interface Employee {
  id: number
  name: string
  email: string
  departmentId: number
  departmentName: string
  createdAt: string
  updatedAt: string
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface ApiError {
  status: number
  error: string
  message: string
  fieldErrors?: Record<string, string>
}
