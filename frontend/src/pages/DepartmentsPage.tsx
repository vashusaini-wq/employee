import { useEffect, useState } from 'react'
import { departmentsApi, employeesApi, HttpError } from '../api/client'
import type { Department } from '../api/types'

interface DepartmentRow extends Department {
  headcount: number | null
}

export function DepartmentsPage() {
  const [rows, setRows] = useState<DepartmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [renamingId, setRenamingId] = useState<number | null>(null)
  const [renameValue, setRenameValue] = useState('')

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const departments = await departmentsApi.list()
      setRows(departments.map((d) => ({ ...d, headcount: null })))
      const counts = await Promise.all(
        departments.map((d) => employeesApi.list({ departmentId: d.id, size: 1 })),
      )
      setRows(
        departments.map((d, index) => ({ ...d, headcount: counts[index].totalElements })),
      )
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to load departments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      await departmentsApi.create(newName.trim())
      setNewName('')
      await load()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to create department')
    }
  }

  function startRename(department: DepartmentRow) {
    setRenamingId(department.id)
    setRenameValue(department.name)
  }

  async function confirmRename(id: number) {
    setError(null)
    try {
      await departmentsApi.rename(id, renameValue.trim())
      setRenamingId(null)
      await load()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to rename department')
    }
  }

  async function handleDelete(department: DepartmentRow) {
    setError(null)
    try {
      await departmentsApi.remove(department.id)
      await load()
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Failed to delete department')
    }
  }

  return (
    <section>
      <h1>Departments</h1>

      <form onSubmit={handleCreate} className="inline-form">
        <input
          aria-label="New department name"
          placeholder="New department name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          required
        />
        <button type="submit">Add department</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}
      {loading ? (
        <p>Loading departments…</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Headcount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((department) => (
              <tr key={department.id}>
                <td>
                  {renamingId === department.id ? (
                    <input
                      aria-label={`Rename ${department.name}`}
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                    />
                  ) : (
                    department.name
                  )}
                </td>
                <td>{department.headcount ?? '…'}</td>
                <td>
                  {renamingId === department.id ? (
                    <>
                      <button onClick={() => confirmRename(department.id)}>Save</button>
                      <button onClick={() => setRenamingId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => startRename(department)}>Rename</button>
                      <button onClick={() => handleDelete(department)}>Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3}>No departments yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}
