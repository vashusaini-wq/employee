package com.employee.service.web;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

/**
 * Exercises the acceptance criteria end to end: an employee stores a
 * department reference, admins can assign/reassign it, employees can be
 * filtered by department, and an employee always has exactly one department.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmployeeDepartmentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void employeeStoresDepartmentReferenceAndCanBeReassigned() throws Exception {
        long engineeringId = createDepartment("Engineering-" + System.nanoTime());
        long salesId = createDepartment("Sales-" + System.nanoTime());

        String createBody = "{\"name\": \"Ada Lovelace\", \"email\": \"ada-%d@example.com\", \"departmentId\": %d}"
                .formatted(System.nanoTime(), engineeringId);

        String response = mockMvc.perform(post("/api/employees")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.departmentId").value(engineeringId))
                .andReturn().getResponse().getContentAsString();

        long employeeId = objectMapper.readTree(response).get("id").asLong();

        // reassign to another department
        mockMvc.perform(patch("/api/employees/{id}/department", employeeId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"departmentId\": %d}".formatted(salesId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departmentId").value(salesId));

        // employee is now listed under the new department, not the old one
        mockMvc.perform(get("/api/employees").param("departmentId", String.valueOf(salesId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == %d)]".formatted(employeeId), hasSize(1)));

        mockMvc.perform(get("/api/employees").param("departmentId", String.valueOf(engineeringId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == %d)]".formatted(employeeId), hasSize(0)));
    }

    @Test
    void listingAllEmployeesWithoutDepartmentFilterIncludesDepartmentDetails() throws Exception {
        long departmentId = createDepartment("Research-" + System.nanoTime());
        String createBody = "{\"name\": \"Katherine Johnson\", \"email\": \"katherine-%d@example.com\", \"departmentId\": %d}"
                .formatted(System.nanoTime(), departmentId);

        String response = mockMvc.perform(post("/api/employees")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long employeeId = objectMapper.readTree(response).get("id").asLong();

        // regression test: the unfiltered list must not throw LazyInitializationException
        // when mapping each Employee's department to a response DTO outside the transaction
        mockMvc.perform(get("/api/employees").param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == %d)].departmentId".formatted(employeeId))
                        .value(hasItem((int) departmentId)));
    }

    @Test
    void creatingEmployeeWithoutDepartmentIsRejected() throws Exception {
        mockMvc.perform(post("/api/employees")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"No Department\", \"email\": \"nodept-%d@example.com\"}"
                                .formatted(System.nanoTime())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.departmentId").exists());
    }

    @Test
    void assigningToUnknownDepartmentReturnsNotFound() throws Exception {
        long departmentId = createDepartment("Marketing-" + System.nanoTime());
        String createBody = "{\"name\": \"Grace Hopper\", \"email\": \"grace-%d@example.com\", \"departmentId\": %d}"
                .formatted(System.nanoTime(), departmentId);

        String response = mockMvc.perform(post("/api/employees")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long employeeId = objectMapper.readTree(response).get("id").asLong();

        mockMvc.perform(patch("/api/employees/{id}/department", employeeId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"departmentId\": 999999}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void deletingDepartmentWithEmployeesIsRejected() throws Exception {
        long departmentId = createDepartment("Finance-" + System.nanoTime());
        String createBody = "{\"name\": \"Alan Turing\", \"email\": \"alan-%d@example.com\", \"departmentId\": %d}"
                .formatted(System.nanoTime(), departmentId);

        mockMvc.perform(post("/api/employees")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/departments/{id}", departmentId))
                .andExpect(status().isConflict());
    }

    private long createDepartment(String name) throws Exception {
        String response = mockMvc.perform(post("/api/departments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"%s\"}".formatted(name)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }
}
