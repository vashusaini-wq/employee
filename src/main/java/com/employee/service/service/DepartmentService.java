package com.employee.service.service;

import com.employee.service.domain.Department;
import com.employee.service.dto.DepartmentRequest;
import com.employee.service.exception.ConflictException;
import com.employee.service.exception.NotFoundException;
import com.employee.service.repository.DepartmentRepository;
import com.employee.service.repository.EmployeeRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;

    public DepartmentService(DepartmentRepository departmentRepository, EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
    }

    public Department create(DepartmentRequest request) {
        if (departmentRepository.existsByNameIgnoreCase(request.name())) {
            throw new ConflictException("A department named '%s' already exists".formatted(request.name()));
        }
        return departmentRepository.save(new Department(request.name()));
    }

    @Transactional(readOnly = true)
    public List<Department> findAll() {
        return departmentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Department getOrThrow(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Department %d not found".formatted(id)));
    }

    public Department update(Long id, DepartmentRequest request) {
        Department department = getOrThrow(id);
        if (!department.getName().equalsIgnoreCase(request.name())
                && departmentRepository.existsByNameIgnoreCase(request.name())) {
            throw new ConflictException("A department named '%s' already exists".formatted(request.name()));
        }
        department.setName(request.name());
        return department;
    }

    public void delete(Long id) {
        Department department = getOrThrow(id);
        if (employeeRepository.countByDepartmentId(id) > 0) {
            throw new ConflictException(
                    "Department %d still has employees assigned to it and cannot be deleted".formatted(id));
        }
        departmentRepository.delete(department);
    }
}
