package com.employee.service.service;

import com.employee.service.domain.Department;
import com.employee.service.domain.Employee;
import com.employee.service.dto.EmployeeRequest;
import com.employee.service.exception.ConflictException;
import com.employee.service.exception.NotFoundException;
import com.employee.service.repository.EmployeeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentService departmentService;

    public EmployeeService(EmployeeRepository employeeRepository, DepartmentService departmentService) {
        this.employeeRepository = employeeRepository;
        this.departmentService = departmentService;
    }

    public Employee create(EmployeeRequest request) {
        if (employeeRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("An employee with email '%s' already exists".formatted(request.email()));
        }
        Department department = departmentService.getOrThrow(request.departmentId());
        return employeeRepository.save(new Employee(request.name(), request.email(), department));
    }

    @Transactional(readOnly = true)
    public Page<Employee> findAll(Long departmentId, Pageable pageable) {
        if (departmentId != null) {
            departmentService.getOrThrow(departmentId);
            return employeeRepository.findByDepartmentId(departmentId, pageable);
        }
        return employeeRepository.findAllWithDepartment(pageable);
    }

    @Transactional(readOnly = true)
    public Employee getOrThrow(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Employee %d not found".formatted(id)));
    }

    public Employee update(Long id, EmployeeRequest request) {
        Employee employee = getOrThrow(id);
        if (!employee.getEmail().equalsIgnoreCase(request.email())
                && employeeRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException("An employee with email '%s' already exists".formatted(request.email()));
        }
        Department department = departmentService.getOrThrow(request.departmentId());
        employee.setName(request.name());
        employee.setEmail(request.email());
        employee.setDepartment(department);
        return employee;
    }

    public Employee assignDepartment(Long id, Long departmentId) {
        Employee employee = getOrThrow(id);
        Department department = departmentService.getOrThrow(departmentId);
        employee.setDepartment(department);
        return employee;
    }

    public void delete(Long id) {
        Employee employee = getOrThrow(id);
        employeeRepository.delete(employee);
    }
}
