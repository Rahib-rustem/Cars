# Spring Boot Backend — Architecture & Development Guide

> Professional Spring Boot 3.5 (Java 21) backend for the Cars Sale Platform.
> REST API, JWT authentication, PostgreSQL, AWS S3, Flyway migrations.

---

## Table of Contents

1. [Project Architecture](#1-project-architecture)
2. [Technology Stack](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [Database Design](#4-database-design)
5. [API Design](#5-api-design)
6. [Authentication & Authorization](#6-authentication--authorization)
7. [Car Listings Module](#7-car-listings-module)
8. [Media Upload (AWS S3)](#8-media-upload-aws-s3)
9. [Search & Filtering](#9-search--filtering)
10. [Dealer Module](#10-dealer-module)
11. [Inquiry Module](#11-inquiry-module)
12. [Admin Module](#12-admin-module)
13. [Error Handling](#13-error-handling)
14. [Validation](#14-validation)
15. [Database Migrations (Flyway)](#15-database-migrations-flyway)
16. [Configuration Management](#16-configuration-management)
17. [Testing Strategy](#17-testing-strategy)
18. [Performance Best Practices](#18-performance-best-practices)
19. [Deployment](#19-deployment)
20. [TODO Tasks](#20-todo-tasks)

---

## 1. Project Architecture

The backend follows a **Layered Architecture** pattern:

```
HTTP Request
    │
    ▼
┌─────────────────────────────────┐
│  Controller Layer               │  ← Receives HTTP, validates input
│  (@RestController)              │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│  Service Layer                  │  ← Business logic lives here
│  (@Service)                     │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│  Repository Layer               │  ← Database access (JPA/Hibernate)
│  (JpaRepository)                │
└────────────────┬────────────────┘
                 │
                 ▼
         PostgreSQL (RDS)
```

### Key Principles
- **Controllers** — thin. Only receive requests, call services, return responses.
- **Services** — fat. All business rules, validation logic, orchestration.
- **Repositories** — data access only. No business logic.
- **DTOs** — never expose JPA entities directly to API consumers.
- **Mappers** — convert between Entity ↔ DTO.

---

## 2. Technology Stack

### Core Framework
| Dependency | Version | Why This Choice |
|---|---|---|
| **Java** | 21 (LTS) | Latest Long-Term Support — virtual threads, pattern matching, modern syntax |
| **Spring Boot** | 3.5.3 | Industry standard, production-proven, massive ecosystem |
| **Maven** | 3.9+ | Build tool — standard in enterprise Java projects |

### Spring Boot Modules
| Module | Version | Purpose |
|---|---|---|
| `spring-boot-starter-web` | 3.5.3 | REST API, embedded Tomcat server |
| `spring-boot-starter-data-jpa` | 3.5.3 | Database ORM (Hibernate under the hood) |
| `spring-boot-starter-security` | 3.5.3 | Auth, CORS, request filtering |
| `spring-boot-starter-validation` | 3.5.3 | Bean validation (`@NotNull`, `@Email`, etc.) |
| `spring-boot-starter-actuator` | 3.5.3 | Health check endpoint for AWS load balancer |

### Database
| Dependency | Version | Why |
|---|---|---|
| `postgresql` driver | latest | Connect to PostgreSQL |
| `flyway-core` | included | Version-controlled DB migrations — never lose schema history |
| `flyway-database-postgresql` | included | Flyway PostgreSQL dialect support |

### Security & Auth
| Dependency | Version | Why |
|---|---|---|
| `jjwt-api` | 0.12.6 | JWT token generation & validation — latest stable, actively maintained |
| `jjwt-impl` | 0.12.6 | JWT implementation |
| `jjwt-jackson` | 0.12.6 | JWT JSON processing |

> **Why JWT?** Stateless — no session storage needed. Perfect for REST APIs and horizontal scaling.

### AWS Integration
| Dependency | Version | Why |
|---|---|---|
| `aws-sdk-s3` | 2.28.0 | AWS SDK v2 — modern async client, better performance than v1 |

### API Documentation
| Dependency | Version | Why |
|---|---|---|
| `springdoc-openapi-starter-webmvc-ui` | 2.8.9 | Auto-generates Swagger UI from code — developers can test API without Postman |

### Developer Tools
| Dependency | Version | Why |
|---|---|---|
| `lombok` | latest | Eliminates boilerplate (`@Getter`, `@Setter`, `@Builder`, `@Slf4j`) |

### Testing
| Dependency | Version | Why |
|---|---|---|
| `spring-boot-starter-test` | 3.5.3 | JUnit 5, Mockito, MockMvc |
| `spring-security-test` | 3.5.3 | Test secured endpoints with mock users |
| `testcontainers-postgresql` | latest | Spin up real PostgreSQL in tests (not H2 fake) |

### Why These Choices (Not Alternatives)
| We Use | We Don't Use | Reason |
|---|---|---|
| Spring Data JPA | Plain JDBC | JPA reduces boilerplate, safer, integrates with Spring |
| Flyway | Hibernate `ddl-auto=update` | Flyway is version-controlled, safe for production — never use auto DDL in prod |
| JWT | Spring Sessions | JWT is stateless — scales horizontally without shared session store |
| AWS SDK v2 | AWS SDK v1 | v2 is modern, async, better API design |
| BCrypt (cost 12) | MD5/SHA | BCrypt is purpose-built for passwords, slow by design |

---

## 3. Project Structure

```
src/main/java/com/cars/
│
├── CarsApplication.java              ← Entry point
│
├── auth/                             ← Authentication module
│   ├── AuthController.java           ← POST /api/auth/register, /login
│   ├── AuthService.java              ← Register + login logic
│   ├── JwtUtil.java                  ← Generate & validate JWT tokens
│   ├── JwtAuthFilter.java            ← Intercepts every request to check JWT
│   ├── RegisterRequest.java          ← DTO (firstName, lastName, email, password, phone, role, companyName?)
│   ├── LoginRequest.java             ← DTO
│   └── AuthResponse.java             ← DTO
│
├── user/                             ← User module
│   ├── User.java                     ← Entity
│   ├── Role.java                     ← Enum: BUYER, DEALER, ADMIN
│   └── UserRepository.java
│
├── car/                              ← Car listing module
│   ├── Car.java                      ← Entity
│   ├── CarController.java            ← REST endpoints
│   ├── CarService.java               ← Business logic
│   ├── CarRepository.java            ← Data access
│   ├── CarSpecification.java         ← Dynamic filtering
│   ├── CarResponse.java              ← DTO (response)
│   ├── CreateCarRequest.java         ← DTO (create/update)
│   ├── FuelType.java                 ← Enum
│   ├── Transmission.java             ← Enum
│   ├── CarCondition.java             ← Enum
│   └── CarStatus.java                ← Enum
│
├── media/                            ← Media upload module
│   ├── CarMedia.java                 ← Entity
│   ├── MediaController.java          ← Upload/delete endpoints
│   ├── MediaService.java             ← S3 upload logic
│   ├── CarMediaRepository.java
│   └── MediaType.java                ← Enum: IMAGE, VIDEO
│
├── dealer/                           ← Dealer profile module
│   ├── Dealer.java                   ← Entity
│   ├── DealerController.java
│   ├── DealerService.java
│   ├── DealerRepository.java
│   └── DealerResponse.java           ← DTO
│
├── inquiry/                          ← Buyer-to-dealer messaging
│   ├── Inquiry.java                  ← Entity
│   ├── InquiryController.java
│   ├── InquiryService.java
│   ├── InquiryRepository.java
│   └── InquiryRequest.java           ← DTO
│
├── admin/                            ← Admin panel API
│   ├── AdminController.java
│   └── AdminService.java
│
├── config/                           ← Configuration
│   ├── SecurityConfig.java           ← Spring Security + CORS
│   ├── JpaConfig.java                ← JPA auditing
│   └── S3Config.java                 ← AWS S3 bean
│
└── common/                           ← Shared utilities
    ├── GlobalExceptionHandler.java   ← Centralized error handling
    ├── PageResponse.java             ← Generic paginated response
    └── ApiResponse.java              ← Generic success/error wrapper

src/main/resources/
├── application.properties            ← Main config
├── application-dev.properties        ← Dev-specific config
├── application-prod.properties       ← Production config
└── db/migration/
    ├── V1__init_schema.sql           ← Initial tables
    ├── V2__add_favorites.sql         ← Phase 2
    └── V3__add_ratings.sql           ← Phase 2
```

---

## 4. Database Design

### Entity Relationship Diagram

```
users
  │
  ├──(1:1)── dealers
  │             │
  │             └──(1:N)── cars
  │                          │
  │                          ├──(1:N)── car_media
  │                          └──(1:N)── inquiries ──(N:1)── users (buyer)
  │
  └──(1:N)── favorites ──(N:1)── cars (Phase 2)
```

### Tables

| Table | Purpose |
|---|---|
| `users` | All platform users (buyers, dealers, admins) |
| `dealers` | Dealer profile info (company, address, etc.) |
| `cars` | Car listings |
| `car_media` | Images and videos attached to car listings |
| `inquiries` | Messages from buyers to dealers about a specific car |
| `favorites` | (Phase 2) Saved cars per user |

### Key Design Decisions
- **Soft delete**: Cars use `status = ARCHIVED` instead of hard delete (keeps history)
- **Audit columns**: `users`, `dealers`, and `cars` have both `created_at` and `updated_at`; `car_media` and `inquiries` have `created_at` only (auto-managed by Spring JPA Auditing)
- **Indexes**: On all foreign keys, status fields, price, make, model (critical for search performance)
- **Constraints**: Email uniqueness, VIN uniqueness (when provided)

---

## 5. API Design

### API Conventions
- Base URL: `/api`
- Versioning strategy: URL prefix (`/api/v1/`) — add when breaking changes needed
- Response format: JSON
- Auth: `Authorization: Bearer <token>` header
- Pagination: `?page=0&size=12&sort=createdAt,desc`

### Endpoints Overview

#### Authentication
```
POST   /api/auth/register        Register new user
POST   /api/auth/login           Login, returns JWT token
GET    /api/auth/me              Get current user info
```

#### Cars (Public reads, Auth for writes)
```
GET    /api/cars                 List cars (with filters, pagination)
GET    /api/cars/{id}            Get single car detail
POST   /api/cars                 Create listing (DEALER only)
PUT    /api/cars/{id}            Update listing (DEALER, own listings)
DELETE /api/cars/{id}            Delete listing (DEALER own, or ADMIN)
PATCH  /api/cars/{id}/status     Change status (ADMIN only)
GET    /api/cars/dealer/{id}     Get listings by dealer
```

#### Media
```
POST   /api/cars/{carId}/media             Upload images/videos (DEALER)
DELETE /api/cars/{carId}/media/{mediaId}   Delete media (DEALER)
POST   /api/cars/{carId}/media/presign     Get pre-signed S3 URL (DEALER)
```

#### Dealers
```
GET    /api/dealers              List all dealers
GET    /api/dealers/{id}         Get dealer profile
PUT    /api/dealers/{id}         Update dealer profile (DEALER own)
POST   /api/dealers/{id}/logo    Upload dealer logo (DEALER)
```

#### Inquiries
```
POST   /api/cars/{carId}/inquiries        Send inquiry (any authenticated user)
GET    /api/dealer/inquiries              Get dealer's inquiries (DEALER)
GET    /api/buyer/inquiries               Get buyer's sent inquiries (BUYER)
PATCH  /api/inquiries/{id}/read           Mark as read (DEALER)
```

#### Admin
```
GET    /api/admin/cars                    All cars with any status
PATCH  /api/admin/cars/{id}/approve       Approve listing
PATCH  /api/admin/cars/{id}/reject        Reject listing
GET    /api/admin/users                   List all users
PATCH  /api/admin/users/{id}/disable      Disable user account
GET    /api/admin/stats                   Platform statistics
```

#### User
```
GET    /api/users/me             Get my profile
PUT    /api/users/me             Update my profile
PUT    /api/users/me/password    Change password
```

### Pagination Response Format
```json
{
  "content": [...],
  "page": 0,
  "size": 12,
  "totalElements": 245,
  "totalPages": 21,
  "last": false
}
```

---

## 6. Authentication & Authorization

### Register Request Fields
| Field | Required | Notes |
|---|---|---|
| firstName | ✅ | |
| lastName | ✅ | |
| email | ✅ | Must be unique |
| password | ✅ | Min 8 characters |
| phone | ✅ | |
| role | ❌ | Defaults to `BUYER` |
| companyName | ❌ | Required when `role = DEALER` |

### Flow
```
1. User sends POST /api/auth/login with email + password
2. Server verifies credentials
3. Server returns JWT token (valid 24 hours)
4. Client stores token (localStorage or httpOnly cookie)
5. Client sends token in every request: Authorization: Bearer <token>
6. JwtAuthFilter intercepts every request, validates token, sets SecurityContext
7. @PreAuthorize annotations on methods check roles
```

### JWT Token Contents
```json
{
  "sub": "user@email.com",
  "iat": 1720000000,
  "exp": 1720086400
}
```

### Role-Based Access
```java
@PreAuthorize("hasRole('ADMIN')")          // Admin only
@PreAuthorize("hasRole('DEALER')")         // Dealer only
@PreAuthorize("hasAnyRole('DEALER', 'ADMIN')")  // Dealer or Admin
@PreAuthorize("isAuthenticated()")         // Any logged-in user
// No annotation = public access
```

### Security Rules Summary
| Endpoint | Public | BUYER | DEALER | ADMIN |
|---|---|---|---|---|
| GET /api/cars | ✅ | ✅ | ✅ | ✅ |
| POST /api/cars | ❌ | ❌ | ✅ | ✅ |
| POST /api/auth/login | ✅ | ✅ | ✅ | ✅ |
| GET /api/admin/** | ❌ | ❌ | ❌ | ✅ |
| Send inquiry | ❌ | ✅ | ✅ | ✅ |

### Token Security Best Practices
- JWT secret: minimum 256-bit key, stored in AWS Secrets Manager
- Token expiration: 24 hours (access token)
- Future: add refresh tokens for better security
- Never log JWT tokens
- Use HTTPS in production to prevent token interception

---

## 7. Car Listings Module

### Car Entity Fields
| Field | Type | Notes |
|---|---|---|
| make | String | Toyota, BMW, Ford, etc. |
| model | String | Corolla, X5, etc. |
| year | Integer | 1900–2030 |
| price | BigDecimal | Exact decimal precision |
| mileage | Integer | In km or miles |
| color | String | |
| fuelType | Enum | GASOLINE, DIESEL, ELECTRIC, HYBRID, PLUG_IN_HYBRID, LPG, CNG |
| transmission | Enum | MANUAL, AUTOMATIC, CVT |
| condition | Enum | NEW, USED, CERTIFIED_PRE_OWNED |
| status | Enum | PENDING_REVIEW, ACTIVE, SOLD, REJECTED, ARCHIVED |
| bodyType | String | Sedan, SUV, Hatchback, etc. |
| engineSize | Integer | In cc (e.g. 2000 = 2.0L) |
| horsepower | Integer | |
| doors | Integer | |
| seats | Integer | |
| description | Text | Up to 4000 chars |
| vin | String | Vehicle Identification Number |
| location | String | City/region |
| country | String | Country of listing |
| viewCount | Integer | Auto-incremented on detail view |

### Listing Lifecycle
```
Dealer creates listing → PENDING_REVIEW
                              │
              ┌───────────────┴───────────────┐
              │                               │
        Admin approves                  Admin rejects
              │                               │
           ACTIVE                         REJECTED
              │
     Dealer marks as sold
              │
            SOLD
              │
     Dealer archives
              │
          ARCHIVED
```

---

## 8. Media Upload (AWS S3)

### Upload Strategy — Two Approaches

#### Option A: Server-Side Upload (Simple)
```
Frontend → POST /api/cars/{id}/media (multipart) → Backend → S3
```
- Simple to implement
- Files pass through your server (slower, uses more bandwidth)
- Good for development and small scale

#### Option B: Pre-signed URL Upload (Best Practice — Use This)
```
Frontend → POST /api/cars/{id}/media/presign → Backend generates URL → Frontend uploads directly to S3
```
- Files go directly to S3, bypassing your server
- Much faster (especially for large videos)
- Server handles metadata only
- Professional approach used by all large platforms

### Pre-signed URL Flow
```
1. Frontend: POST /api/cars/{carId}/media/presign
   Body: { filename: "car-front.jpg", contentType: "image/jpeg", fileSize: 2048000 }

2. Backend: Generate S3 pre-signed URL (valid 15 minutes)
   Response: { uploadUrl: "https://s3.amazonaws.com/...", mediaId: 123, s3Key: "cars/45/uuid.jpg" }

3. Frontend: PUT <uploadUrl> with file content
   Headers: Content-Type: image/jpeg

4. Frontend: POST /api/cars/{carId}/media/confirm
   Body: { mediaId: 123 }
   (Backend marks media as uploaded)
```

### CarMedia Entity Fields
| Field | Type | Notes |
|---|---|---|
| url | String | Full CloudFront URL |
| s3Key | String | S3 object key (used to build URL) |
| mediaType | Enum | IMAGE, VIDEO |
| isPrimary | Boolean | Cover image shown in listings grid |
| displayOrder | Integer | Sort order in gallery |
| fileSizeBytes | Long | File size in bytes |
| contentType | String | MIME type (e.g. image/jpeg) |

### File Validation Rules
- Images: max 10MB, allowed types: JPEG, PNG, WebP
- Videos: max 200MB, allowed types: MP4, MOV, AVI
- Max images per listing: 20
- Max videos per listing: 3
- Minimum 1 image required to publish listing

### S3 Key Naming
```
cars/{carId}/{UUID}.{ext}     ← car media
dealers/{dealerId}/logo.{ext} ← dealer logos
```

---

## 9. Search & Filtering

### Search Parameters
| Parameter | Type | Example |
|---|---|---|
| make | String | `?make=Toyota` |
| model | String | `?model=Corolla` |
| yearMin | Integer | `?yearMin=2018` |
| yearMax | Integer | `?yearMax=2024` |
| priceMin | BigDecimal | `?priceMin=5000` |
| priceMax | BigDecimal | `?priceMax=30000` |
| mileageMax | Integer | `?mileageMax=100000` |
| fuelType | Enum | `?fuelType=ELECTRIC` |
| transmission | Enum | `?transmission=AUTOMATIC` |
| condition | Enum | `?condition=USED` |
| bodyType | String | `?bodyType=SUV` |
| location | String | `?location=London` |

### Pagination & Sorting
```
?page=0&size=12&sort=price,asc
?page=0&size=12&sort=createdAt,desc
?page=0&size=12&sort=mileage,asc
```

### JPA Specification Pattern
The search uses Spring Data JPA Specifications — this builds dynamic SQL queries based on which parameters are provided. It is clean, type-safe, and avoids raw SQL injection risks.

### Future: Full-Text Search
For Phase 2, consider adding PostgreSQL full-text search for free-text queries like "red BMW automatic":
```sql
CREATE INDEX idx_cars_search ON cars USING gin(to_tsvector('english', make || ' ' || model || ' ' || description));
```
Or integrate **Elasticsearch / OpenSearch** for advanced search.

---

## 10. Dealer Module

### Dealer Profile Fields
- Company name
- Description / bio
- Logo URL (stored in S3)
- Website URL
- Address, city, country
- Phone
- Verified status (set by admin)

### Dealer Verification Flow
- Dealer registers → `verified = false`
- Admin reviews and sets `verified = true`
- Verified badge shown on listings

---

## 11. Inquiry Module

### Inquiry Flow
```
Buyer views car detail page
    → clicks "Contact Dealer"
    → fills: name, email, phone, message
    → POST /api/cars/{carId}/inquiries
    → stored in database
    → email notification sent to dealer (Phase 2)
    → dealer sees in dashboard
    → dealer marks as read
```

### Best Practices
- Allow inquiry without account (guest inquiry) — include contact details in form
- Allow inquiry with account — pre-fill contact details from user profile
- Prevent spam: rate limit per IP (max 5 inquiries per hour)
- Anti-spam: add honeypot field to inquiry form

---

## 12. Admin Module

### Admin Dashboard APIs
- List all cars with any status (including PENDING_REVIEW)
- Approve / reject listings with optional notes
- List all users
- Disable/enable user accounts
- View platform stats:
  - Total listings (by status)
  - Total users (by role)
  - Total inquiries
  - Most viewed cars
  - New listings today/this week

### Admin Notification (Future)
- Email alert when new listing submitted for review
- Daily summary email of pending listings

---

## 13. Error Handling

All errors are handled centrally in `GlobalExceptionHandler`. Never return stack traces to clients.

### Standard Error Response Format
```json
{
  "status": 404,
  "message": "Car not found: 123",
  "timestamp": "2026-07-04T10:00:00"
}
```

### Validation Error Response Format
```json
{
  "status": 400,
  "message": "Validation failed",
  "errors": {
    "price": "must be greater than 0",
    "year": "must be between 1900 and 2030"
  }
}
```

### HTTP Status Codes Used
| Code | When |
|---|---|
| 200 | Success |
| 201 | Resource created |
| 204 | Success, no content (delete) |
| 400 | Bad request / validation failure |
| 401 | Not authenticated |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict (e.g. email already exists) |
| 500 | Unexpected server error |

---

## 14. Validation

Use Jakarta Bean Validation annotations on all request DTOs:

```java
@NotBlank                          // string is not null/empty/whitespace
@NotNull                           // field is not null
@Email                             // valid email format
@Size(min = 8)                     // string length
@Min(0) @Max(2030)                 // number range
@DecimalMin("0.01")                // decimal minimum
@Pattern(regexp = "...")           // regex pattern
```

**Never trust client input.** Validate all incoming data at the controller layer.

---

## 15. Database Migrations (Flyway)

### How Flyway Works
- Flyway runs on startup and checks `db/migration/` folder
- It applies SQL files in version order (V1, V2, V3...)
- It tracks applied migrations in a `flyway_schema_history` table
- Never edit an already-applied migration file — create a new one

### Naming Convention
```
V{version}__{description}.sql

V1__init_schema.sql
V2__add_favorites_table.sql
V3__add_car_rating_column.sql
V4__add_full_text_search_index.sql
```

### Migration Best Practices
- Each migration should do one thing
- Make migrations idempotent where possible (`CREATE TABLE IF NOT EXISTS`)
- Never drop columns without a deprecation period
- Test migrations on a copy of production data before applying
- Run `flyway validate` in CI before deploying

---

## 16. Configuration Management

### Profiles
```
application.properties          ← Shared config (all envs)
application-dev.properties      ← Development (local)
application-prod.properties     ← Production (AWS)
```

### Activate Profile
```bash
# Local development
SPRING_PROFILES_ACTIVE=dev

# AWS Elastic Beanstalk environment variable
SPRING_PROFILES_ACTIVE=prod
```

### Production Config Best Practices
- Never commit `application-prod.properties` to Git
- All secrets via environment variables or AWS Secrets Manager
- Use `${VAR_NAME:default_value}` syntax for safe defaults
- Disable Swagger UI in production: `springdoc.swagger-ui.enabled=false`
- Set `spring.jpa.show-sql=false` in production (performance)
- Enable production logging level: `logging.level.com.cars=INFO`

---

## 17. Testing Strategy

### Test Pyramid
```
         /\
        /  \    E2E Tests (few — integration with frontend)
       /────\
      /      \  Integration Tests (medium — test full API flows)
     /────────\
    /          \ Unit Tests (many — test services in isolation)
   /────────────\
```

### Unit Tests
- Test `CarService`, `AuthService`, `MediaService` in isolation
- Mock repositories with `@MockBean` or Mockito
- Test all business logic branches, edge cases, error scenarios
- Naming: `shouldReturnCarsWhenStatusIsActive()`, `shouldThrowExceptionWhenEmailAlreadyExists()`

### Integration Tests
- Use `@SpringBootTest` with a test database (H2 in-memory or PostgreSQL Testcontainers)
- Test full HTTP flows: request → controller → service → repository → response
- Use `MockMvc` to simulate HTTP requests
- Test auth flows: register, login, protected endpoints

### Test Database
Use **Testcontainers** for integration tests — spins up a real PostgreSQL container:
```java
@Testcontainers
@SpringBootTest
class CarControllerTest {
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");
}
```

### What to Test (Priority Order)
- [ ] `AuthService` — register, login, invalid credentials
- [ ] `CarService` — CRUD, status transitions, authorization checks
- [ ] `CarController` — API endpoint responses, pagination, filters
- [ ] `MediaService` — upload, delete, validation
- [ ] `GlobalExceptionHandler` — error response formats
- [ ] JWT token generation and validation

---

## 18. Performance Best Practices

### Database
- [ ] Add indexes on: `cars.make`, `cars.model`, `cars.price`, `cars.status`, `cars.dealer_id`
- [ ] Use `FetchType.LAZY` on all `@ManyToOne` and `@OneToMany` relationships (avoid N+1)
- [ ] Use `@Query` with JOIN FETCH when you need related data in one query
- [ ] Enable Hibernate second-level cache for frequently read, rarely changed data (car makes list)
- [ ] Use database connection pooling — HikariCP (included in Spring Boot, configured by default)
- [ ] Set HikariCP pool size based on expected load: `spring.datasource.hikari.maximum-pool-size=20`

### API
- [ ] Add pagination to ALL list endpoints — never return unbounded results
- [ ] Use response compression: `server.compression.enabled=true`
- [ ] Add `@Transactional(readOnly = true)` to all read-only service methods
- [ ] Cache popular/slow queries with Spring Cache + Redis (Phase 2)

### S3 Media
- [ ] Always use CloudFront URLs (not direct S3 URLs) in responses
- [ ] Resize/compress images server-side before storing (or use AWS Lambda trigger on S3)
- [ ] Generate thumbnail URLs alongside full-size URLs

---

## 19. Deployment

### Build the JAR
```bash
mvn clean package -DskipTests
# Output: target/cars-backend-0.0.1-SNAPSHOT.jar
```

### Deploy to Elastic Beanstalk
```bash
# Install EB CLI
pip install awsebcli

# Initialize EB in project
eb init cars-backend --region eu-central-1 --platform "java-21"

# Create environment
eb create cars-prod --instance-type t3.small

# Deploy
eb deploy cars-prod
```

### CI/CD Pipeline (GitHub Actions — Phase 2)
```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]
jobs:
  deploy:
    steps:
      - Run tests
      - Build JAR
      - Deploy to Elastic Beanstalk
```

### Health Check Endpoint
```
GET /actuator/health
Response: { "status": "UP" }
```
Add `spring-boot-starter-actuator` dependency. Elastic Beanstalk pings this every 30 seconds.

---

## 20. TODO Tasks

### Setup
- [ ] Install Java 21 (Amazon Corretto) locally
- [ ] Install Maven
- [ ] Install IntelliJ IDEA (recommended IDE)
- [ ] Install PostgreSQL locally (for development)
- [ ] Create local database `carsdb`
- [ ] Clone/create project and run locally

### Core Backend
- [ ] Implement `AuthController` + `AuthService` (register, login)
- [ ] Implement `JwtUtil` + `JwtAuthFilter`
- [ ] Configure `SecurityConfig` (CORS, JWT filter, role rules)
- [ ] Implement `CarController` + `CarService` (CRUD)
- [ ] Implement `CarSpecification` (search filters)
- [ ] Implement `MediaService` (S3 upload) — server-side upload first
- [ ] Implement pre-signed URL upload (upgrade from server-side)
- [ ] Implement `DealerController` + `DealerService`
- [ ] Implement `InquiryController` + `InquiryService`
- [ ] Implement `AdminController` + `AdminService`

### Database
- [ ] Write `V1__init_schema.sql` Flyway migration
- [ ] Verify migration runs cleanly on fresh database
- [ ] Add seed data migration for development (`V99__dev_seed_data.sql`)
- [ ] Add indexes migration for performance

### Security & Quality
- [ ] Ensure no entity is returned directly from API (always use DTOs)
- [ ] Add input validation on all request DTOs
- [ ] Test all auth scenarios (wrong password, expired token, wrong role)
- [ ] Add rate limiting for auth endpoints (prevent brute force)
- [ ] Add request logging (log method, path, status, duration)

### AWS Integration
- [ ] Configure S3 in `S3Config.java`
- [ ] Test image upload to S3 locally (with real credentials)
- [ ] Test CloudFront URL delivery
- [ ] Test pre-signed URL upload flow end-to-end

### Testing
- [ ] Write unit tests for `AuthService`
- [ ] Write unit tests for `CarService`
- [ ] Write integration tests for `AuthController`
- [ ] Write integration tests for `CarController`
- [ ] Set up Testcontainers for PostgreSQL tests

### Documentation
- [ ] Ensure Swagger UI works at `/swagger-ui.html`
- [ ] Add descriptions to all API endpoints
- [ ] Document all request/response schemas in Swagger

### Deployment
- [ ] Set up Elastic Beanstalk environment
- [ ] Configure all environment variables on EB
- [ ] Deploy first version and test
- [ ] Set up billing alarm on AWS
- [ ] Set up CloudWatch alarm for 5XX errors
- [ ] Add Spring Boot Actuator for health checks

---

## Reference Links

- [Spring Boot Docs](https://docs.spring.io/spring-boot/docs/current/reference/html/)
- [Spring Security Docs](https://docs.spring.io/spring-security/reference/)
- [Spring Data JPA Docs](https://docs.spring.io/spring-data/jpa/reference/)
- [Flyway Docs](https://documentation.red-gate.com/fd)
- [AWS SDK v2 for Java](https://docs.aws.amazon.com/sdk-for-java/latest/developer-guide/)
- [jjwt Docs](https://github.com/jwtk/jjwt)
- [SpringDoc OpenAPI](https://springdoc.org/)
