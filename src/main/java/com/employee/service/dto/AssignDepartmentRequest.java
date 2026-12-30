package com.employee.service.dto;

import jakarta.validation.constraints.NotNull;

public record AssignDepartmentRequest(
        @NotNull(message = "departmentId is required")
        Long departmentId) {
}
