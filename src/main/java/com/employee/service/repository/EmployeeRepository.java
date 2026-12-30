package com.employee.service.repository;

import com.employee.service.domain.Employee;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    /**
     * Join-fetches department so the page's content can be mapped to a
     * response DTO after this read-only transaction has closed, without
     * hitting the lazy Employee.department proxy outside a session.
     */
    @Query(value = "select e from Employee e join fetch e.department",
            countQuery = "select count(e) from Employee e")
    Page<Employee> findAllWithDepartment(Pageable pageable);

    @Query(value = "select e from Employee e join fetch e.department where e.department.id = :departmentId",
            countQuery = "select count(e) from Employee e where e.department.id = :departmentId")
    Page<Employee> findByDepartmentId(@Param("departmentId") Long departmentId, Pageable pageable);

    List<Employee> findByDepartmentId(Long departmentId);

    boolean existsByEmailIgnoreCase(String email);

    long countByDepartmentId(Long departmentId);
}
