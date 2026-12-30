# employee-service

Spring Boot REST API for managing employees and departments, including the
employee-department relation: every employee belongs to exactly one
department, and admins can assign or reassign it.

## Stack

- Java 17, Spring Boot 4.2 (Web, Data JPA, Validation, Flyway)
- PostgreSQL in production; H2 (Postgres compatibility mode) for tests
- Maven (wrapper included — no local Maven install required)

## Running

```
./mvnw spring-boot:run
```

Configure the database via environment variables (defaults target a local
Postgres instance):

- `DB_URL` (default `jdbc:postgresql://localhost:5432/employee`)
- `DB_USERNAME` (default `employee`)
- `DB_PASSWORD` (default `employee`)

Schema is managed by Flyway migrations under `src/main/resources/db/migration`.

## Tests

```
./mvnw test
```

## API

### Departments

| Method | Path                   | Description                  |
|--------|------------------------|-------------------------------|
| POST   | `/api/departments`     | Create a department           |
| GET    | `/api/departments`     | List departments              |
| GET    | `/api/departments/{id}`| Get a department              |
| PUT    | `/api/departments/{id}`| Rename a department           |
| DELETE | `/api/departments/{id}`| Delete a department (rejected if it still has employees) |

### Employees

| Method | Path                           | Description                                   |
|--------|--------------------------------|------------------------------------------------|
| POST   | `/api/employees`               | Create an employee (requires `departmentId`)    |
| GET    | `/api/employees?departmentId=` | List employees, optionally filtered by department, paginated |
| GET    | `/api/employees/{id}`          | Get an employee                                 |
| PUT    | `/api/employees/{id}`          | Update an employee (including department)      |
| PATCH  | `/api/employees/{id}/department`| Assign/reassign an employee's department (`{"departmentId": <id>}`) |
| DELETE | `/api/employees/{id}`          | Delete an employee                              |

An employee's `department_id` is a mandatory foreign key, so an employee
always belongs to exactly one department — there is no "unassigned" state.
