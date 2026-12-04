# Campus Placement Portal — Spring Boot Backend

This is a backend foundation generated after inspecting the supplied React + TypeScript + Vite frontend archive.

## Stack
- Java 21, Spring Boot 3.4.5, Maven
- MySQL, Spring Data JPA, Flyway
- Spring Security, JWT, BCrypt
- Swagger/OpenAPI

## Implemented in this starter
- Student registration and login with JWT
- BCrypt password hashing and role-based security
- Student self-profile read/update
- Admin student listing
- Company CRUD
- Job-role CRUD
- Application submission, duplicate prevention, admin status updates and history
- Basic dynamic eligibility endpoint
- Notifications and read tracking
- Admin dashboard summary
- Flyway schema migration and Swagger UI

## Important scope note
This ZIP is a working **backend foundation**, not yet a fully completed implementation of every screen and workflow in the frontend. The uploaded frontend includes additional functionality for placement drives/rounds, resume uploads, assignment files and evaluation, online test authoring/attempts/scoring, performance analytics, CSV reports, notification preferences and richer eligibility/profile-completion rules. Those require additional endpoints, entities, DTO mapping and tests before the frontend can be switched completely away from localStorage. Do not represent those modules as complete yet.

The frontend's current domain model uses string IDs and camelCase nested objects; this starter uses numeric database IDs and JPA entities. A frontend adapter/DTO mapping layer is required for a seamless integration. Do not blindly replace all frontend services until this mapping is implemented.

## Requirements
- JDK 21
- MySQL 8+
- Maven 3.9+

## Database
Create the database (or allow the configured URL to create it):
```sql
CREATE DATABASE campus_placement_portal;
```

## Environment configuration (PowerShell)
Set these before running:
```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/campus_placement_portal?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:JWT_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
$env:FRONTEND_ORIGIN="http://localhost:5173"
```
Never commit real passwords or JWT secrets.

## Run in VS Code terminal
From this folder:
```powershell
mvn clean spring-boot:run
```
Backend base URL: `http://localhost:8080`
Swagger UI: `http://localhost:8080/swagger-ui/index.html`

## Initial API usage
Register a student:
```http
POST /api/auth/register
Content-Type: application/json
{
  "fullName": "Demo Student",
  "email": "student@example.com",
  "registrationNumber": "REG2026001",
  "password": "ChangeMe123",
  "department": "CSE",
  "graduationYear": 2027
}
```
Login:
```http
POST /api/auth/login
Content-Type: application/json
{
  "email": "student@example.com",
  "password": "ChangeMe123"
}
```
Send the returned token as:
`Authorization: Bearer <token>`

### Admin account
No default admin password is created. Create the first admin through a controlled database/admin bootstrap procedure before using admin-only endpoints. Do not expose public admin self-registration.

## Frontend connection
Set the frontend API base URL to `http://localhost:8080/api`. The current frontend uses localStorage repositories and expects string IDs and its existing TypeScript object shapes. Add a typed API adapter that converts the backend DTOs into the existing models, then migrate one service at a time. Keep the current UI unchanged.

## API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/students/me`
- `PUT /api/students/me`
- `GET /api/students` (ADMIN)
- `GET/POST/PUT/DELETE /api/companies`
- `GET/POST/PUT/DELETE /api/job-roles`
- `POST /api/applications?jobRoleId=...`
- `GET /api/applications/my`
- `GET /api/applications` (ADMIN)
- `PUT /api/applications/{id}/status` (ADMIN)
- `GET /api/eligibility/job-roles/{id}`
- `GET /api/notifications`
- `PUT /api/notifications/{id}/read`
- `GET /api/admin/dashboard` (ADMIN)

## Next development milestones
1. Introduce DTOs matching `src/models/types.ts` and preserve frontend string IDs through stable public IDs.
2. Port exact profile completion and eligibility calculations from `src/eligibility/eligibility.service.ts` and `src/student/student.service.ts`.
3. Implement placement drives and round management from `src/admin/placement.service.ts`.
4. Implement assignment metadata, binary file storage, submissions, evaluation and notifications.
5. Implement online test authoring, server-only answer keys, timed attempts, scoring, rankings and application-stage updates.
6. Implement full performance and report aggregation, including CSV exports.
7. Add forgot/reset password with expiring, single-use reset tokens and email delivery.
8. Add full integration tests and frontend service adapters.
9. Verify all routes against the actual React pages before disabling mock repositories.
