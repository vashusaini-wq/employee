package com.employee.service.dto;

import com.employee.service.domain.Employee;
import java.time.Instant;

public record EmployeeResponse(
        Long id,
        String name,
        String email,
        Long departmentId,
        String departmentName,
        Instant createdAt,
        Instant updatedAt) {

    public static EmployeeResponse from(Employee employee) {
        return new EmployeeResponse(
                employee.getId(),
                employee.getName(),
                employee.getEmail(),
                employee.getDepartment().getId(),
                employee.getDepartment().getName(),
                employee.getCreatedAt(),
                employee.getUpdatedAt());
    }
}
