import { NavLink, Route, Routes } from 'react-router-dom'
import './App.css'
import { DepartmentsPage } from './pages/DepartmentsPage'
import { EmployeesPage } from './pages/EmployeesPage'

function App() {
  return (
    <div className="app">
      <nav>
        <NavLink to="/" end>
          Employees
        </NavLink>
        <NavLink to="/departments">Departments</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<EmployeesPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
