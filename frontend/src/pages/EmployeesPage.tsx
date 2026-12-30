import { useEffect, useState } from 'react'
import { departmentsApi, employeesApi, HttpError } from '../api/client'
import type { Department, Employee } from '../api/types'

const PAGE_SIZE = 20

export function EmployeesPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(0)
  const [departmentFilter, setDepartmentFilter] = useState<number | ''>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({ name: '', email: '', departmentId: '' })
  const [editingId, setEditingId] = useState<number | null>(null)

  async function loadDepartments() {
    setDepartments(await departmentsApi.list())
  }

  async function loadEmployees() {
    setLoading(true)
    setError(null)
    try {
      const result = await employeesApi.list({
        departmentId: departmentFilter === '' ? undefined : departmentFilter,
        page,
        size: PAGE_SIZE,
      })
      setEmployees(result.content)
      setTotalPages(result.totalPages)
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to load employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDepartments()
  }, [])

  useEffect(() => {
    loadEmployees()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departmentFilter, page])

  function resetForm() {
    setForm({ name: '', email: '', departmentId: '' })
    setEditingId(null)
  }

  function startEdit(employee: Employee) {
    setEditingId(employee.id)
    setForm({
      name: employee.name,
      email: employee.email,
      departmentId: String(employee.departmentId),
    })
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    const input = {
      name: form.name.trim(),
      email: form.email.trim(),
      departmentId: Number(form.departmentId),
    }
    try {
      if (editingId !== null) {
        await employeesApi.update(editingId, input)
      } else {
        await employeesApi.create(input)
      }
      resetForm()
      await loadEmployees()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to save employee')
    }
  }

  async function handleDelete(employee: Employee) {
    setError(null)
    try {
      await employeesApi.remove(employee.id)
      if (editingId === employee.id) resetForm()
      await loadEmployees()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to delete employee')
    }
  }

  async function handleReassign(employee: Employee, departmentId: number) {
    setError(null)
    try {
      await employeesApi.assignDepartment(employee.id, departmentId)
      await loadEmployees()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to reassign department')
    }
  }

  return (
    <section>
      <h1>Employees</h1>

      <div className="filter-bar">
        <label htmlFor="department-filter">Filter by department</label>
        <select
          id="department-filter"
          value={departmentFilter}
          onChange={(e) => {
            setPage(0)
            setDepartmentFilter(e.target.value === '' ? '' : Number(e.target.value))
          }}
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handleSubmit} className="employee-form">
        <input
          aria-label="Name"
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          aria-label="Email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <select
          aria-label="Department"
          value={form.departmentId}
          onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
          required
        >
          <option value="" disabled>
            Select department
          </option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <button type="submit">{editingId !== null ? 'Save changes' : 'Add employee'}</button>
        {editingId !== null && (
          <button type="button" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {loading ? (
        <p>Loading employees…</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.id}>
                  <td>{employee.name}</td>
                  <td>{employee.email}</td>
                  <td>
                    <select
                      aria-label={`Reassign department for ${employee.name}`}
                      value={employee.departmentId}
                      onChange={(e) => handleReassign(employee, Number(e.target.value))}
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button onClick={() => startEdit(employee)}>Edit</button>
                    <button onClick={() => handleDelete(employee)}>Delete</button>
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={4}>No employees found.</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="pagination">
            <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span>
              Page {page + 1} of {Math.max(totalPages, 1)}
            </span>
            <button disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </section>
  )
}
