# Best Practices & Coding Standards

> Professional coding standards, conventions, and architectural rules for the Cars Sale Platform.
> Every developer on this project must follow these standards.

---

## Table of Contents

1. [Git Workflow](#1-git-workflow)
2. [Backend Coding Standards (Java/Spring Boot)](#2-backend-coding-standards-javaspring-boot)
3. [Frontend Coding Standards (Next.js/TypeScript)](#3-frontend-coding-standards-nextjstypescript)
4. [API Design Standards](#4-api-design-standards)
5. [Database Standards](#5-database-standards)
6. [Security Checklist](#6-security-checklist)
7. [Performance Checklist](#7-performance-checklist)
8. [Logging Standards](#8-logging-standards)
9. [Error Handling Standards](#9-error-handling-standards)
10. [Code Review Checklist](#10-code-review-checklist)

---

## 1. Git Workflow

### Branch Strategy (GitHub Flow)
```
main                  ← Production-ready code only. Never commit directly.
  └── feature/add-car-search          ← New feature
  └── feature/dealer-dashboard
  └── fix/car-image-upload-error      ← Bug fix
  └── chore/update-dependencies       ← Maintenance
  └── docs/update-api-docs            ← Documentation only
```

### Branch Naming Rules
```
feature/{short-description}     ← New features
fix/{short-description}         ← Bug fixes
chore/{short-description}       ← Config, deps, CI
docs/{short-description}        ← Documentation
refactor/{short-description}    ← Code improvements, no new features
```

### Commit Message Convention (Conventional Commits)
```
<type>(<scope>): <short summary>

type:
  feat     → new feature
  fix      → bug fix
  docs     → documentation only
  style    → formatting, no logic change
  refactor → code change that's neither fix nor feature
  test     → adding or fixing tests
  chore    → build process, dependency updates
  perf     → performance improvement

scope (optional):
  auth, cars, media, dealer, inquiry, admin, frontend, backend, aws

Examples:
  feat(cars): add price range filter to search
  fix(auth): resolve JWT token expiry not being checked
  feat(media): implement S3 pre-signed URL upload
  chore(deps): update spring boot to 3.5.3
  docs(api): add swagger annotations to car endpoints
```

### Pull Request Rules
- Every feature goes through a Pull Request — never push directly to `main`
- PR title follows the same convention as commit messages
- PR must include: what changed, why, how to test
- At least one approval before merging
- All CI checks must pass (tests, lint, build)
- Squash commits when merging to keep history clean

### Release Tags
```
v1.0.0   ← Major release (breaking changes)
v1.1.0   ← Minor release (new features)
v1.1.1   ← Patch release (bug fixes)
```

---

## 2. Backend Coding Standards (Java/Spring Boot)

### Package Naming Convention
```
com.cars.{module}.{layer}

Examples:
  com.cars.car.CarController
  com.cars.car.CarService
  com.cars.car.CarRepository
  com.cars.auth.JwtUtil
  com.cars.common.GlobalExceptionHandler
```

### Class Naming Rules
| Type | Convention | Example |
|---|---|---|
| Entity | PascalCase, no suffix | `Car`, `User`, `Dealer` |
| Controller | PascalCase + `Controller` | `CarController` |
| Service | PascalCase + `Service` | `CarService` |
| Repository | PascalCase + `Repository` | `CarRepository` |
| DTO (request) | PascalCase + `Request` | `CreateCarRequest` |
| DTO (response) | PascalCase + `Response` | `CarResponse` |
| Exception | PascalCase + `Exception` | `ResourceNotFoundException` |
| Enum | PascalCase | `CarStatus`, `FuelType` |
| Config | PascalCase + `Config` | `SecurityConfig`, `S3Config` |

### Method Naming Rules
```java
// Repository methods
findByEmail(String email)
findByStatusAndDealerId(CarStatus status, Long dealerId)
existsByEmail(String email)
countByStatus(CarStatus status)
deleteByCarId(Long carId)

// Service methods
createCar(CreateCarRequest request, Long userId)
getCarById(Long id)
updateCar(Long id, CreateCarRequest request, Long userId)
deleteCar(Long id, Long userId, boolean isAdmin)
getCarsWithFilters(CarFilters filters, Pageable pageable)

// Controller methods — match HTTP verb + resource
getCars(...)            // GET /cars
getCarById(Long id)     // GET /cars/{id}
createCar(...)          // POST /cars
updateCar(...)          // PUT /cars/{id}
deleteCar(...)          // DELETE /cars/{id}
```

### Controller Rules
```java
// GOOD — Controller is thin. Only receives, delegates, returns.
@PostMapping
public ResponseEntity<CarResponse> createCar(
        @Valid @RequestBody CreateCarRequest request,
        @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(carService.createCar(request, user.getId()));
}

// BAD — Business logic in controller
@PostMapping
public ResponseEntity<CarResponse> createCar(...) {
    if (user.getRole() != Role.DEALER) throw ...  // ← belongs in service
    Car car = new Car();
    car.setMake(request.getMake());               // ← belongs in service
    carRepository.save(car);                      // ← never call repository from controller
    return ResponseEntity.ok(CarResponse.from(car));
}
```

### Service Rules
```java
// Always annotate read operations
@Transactional(readOnly = true)
public Page<CarResponse> getCars(...) { ... }

// Write operations need full @Transactional
@Transactional
public CarResponse createCar(...) { ... }

// Throw specific exceptions — never return null
public CarResponse getCarById(Long id) {
    return carRepository.findById(id)
        .map(CarResponse::from)
        .orElseThrow(() -> new EntityNotFoundException("Car not found: " + id));
    // NEVER: return null;
}
```

### Entity Rules
```java
// GOOD — Lazy loading on all relationships (prevents N+1)
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "dealer_id")
private Dealer dealer;

// BAD — Eager loading (loads everything, even when not needed)
@ManyToOne(fetch = FetchType.EAGER)  // ← avoid unless you have specific reason
private Dealer dealer;

// Always use @Builder with @NoArgsConstructor + @AllArgsConstructor
@Builder
@NoArgsConstructor
@AllArgsConstructor

// Never use @Data on entities (causes issues with bidirectional relationships)
// Use @Getter @Setter instead
@Getter
@Setter
```

### DTO Rules
- **Never** return JPA entities directly from API — always map to DTOs
- Request DTOs: have validation annotations (`@NotBlank`, `@NotNull`, `@Email`, etc.)
- Response DTOs: have a static `from(Entity entity)` factory method
- Never put business logic in DTOs

```java
// GOOD
@GetMapping("/{id}")
public ResponseEntity<CarResponse> getCar(@PathVariable Long id) {
    return ResponseEntity.ok(carService.getCarById(id)); // returns DTO
}

// BAD — exposes entity directly
@GetMapping("/{id}")
public ResponseEntity<Car> getCar(@PathVariable Long id) {
    return ResponseEntity.ok(carRepository.findById(id).get()); // exposes entity
}
```

### Exception Handling Rules
```java
// Create specific, meaningful exceptions
throw new EntityNotFoundException("Car not found: " + id);
throw new AccessDeniedException("You do not own this listing");
throw new IllegalArgumentException("Email already in use: " + email);
throw new BusinessException("Cannot approve a listing that is already active");

// NEVER swallow exceptions
try {
    doSomething();
} catch (Exception e) {
    // BAD: empty catch
    // BAD: e.printStackTrace()
    log.error("Failed to process car {}: {}", carId, e.getMessage(), e);
    throw new ServiceException("Failed to process car", e);
}
```

### Logging Standards
```java
// Use SLF4J + Lombok @Slf4j
@Slf4j
@Service
public class CarService {

    public CarResponse createCar(CreateCarRequest request, Long userId) {
        log.info("Creating car listing for dealer userId={}, make={}, model={}",
                 userId, request.getMake(), request.getModel());

        // ... business logic ...

        log.info("Car listing created successfully carId={}, dealerId={}",
                 savedCar.getId(), savedCar.getDealer().getId());
        return CarResponse.from(savedCar);
    }
}

// Log levels:
// ERROR — something broke, needs immediate attention
// WARN  — unexpected but recoverable situation
// INFO  — important business events (car created, user registered)
// DEBUG — detailed flow for debugging (only enabled in dev)

// NEVER log sensitive data
log.info("User login email={}", email);        // OK
log.info("User login password={}", password);  // NEVER — security risk
log.info("JWT token={}", token);               // NEVER — security risk
```

### Configuration Rules
```java
// GOOD — use @Value with default fallback
@Value("${app.jwt.expiration-ms:86400000}")
private long jwtExpirationMs;

// GOOD — bind config to a @ConfigurationProperties class
@ConfigurationProperties(prefix = "app.aws")
@Component
public class AwsProperties {
    private String region;
    private String s3BucketName;
    // getters/setters
}

// BAD — hardcoded values anywhere in code
private static final String BUCKET = "my-cars-bucket"; // ← never hardcode
```

### Spring Boot Project Structure Best Practices
```
Each module (car, auth, dealer, etc.) is self-contained:
  - Entity
  - Repository
  - Service
  - Controller
  - DTOs (Request/Response)
  - Enums

Cross-cutting concerns go in:
  - config/     ← Spring beans, security, CORS
  - common/     ← Exception handler, generic DTOs, utilities

Never have circular dependencies between modules.
If car needs dealer, car imports from dealer package (one direction only).
```

---

## 3. Frontend Coding Standards (Next.js/TypeScript)

### File & Folder Naming
```
Components:    PascalCase     CarCard.tsx, MediaUploader.tsx
Pages:         lowercase      page.tsx, layout.tsx (Next.js convention)
Hooks:         camelCase      useCars.ts, useMediaUpload.ts
Utilities:     camelCase      formatPrice.ts, cn.ts
Types:         camelCase      car.ts, user.ts
Constants:     camelCase      constants.ts, carMakes.ts
API files:     camelCase      cars.ts, dealers.ts
```

### Component Structure (Standard Template)
```typescript
// 1. Imports — external first, then internal
import { useState } from 'react'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'

import { CarCard } from '@/components/cars/CarCard'
import { getCars } from '@/lib/api/cars'
import type { CarFilters } from '@/types/car'

// 2. Types/interfaces for this component
interface CarGridProps {
  filters: CarFilters
  className?: string
}

// 3. Component — one per file
export function CarGrid({ filters, className }: CarGridProps) {
  // 4. Hooks at the top
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const { data, isLoading, error } = useCars(filters)

  // 5. Early returns for loading/error states
  if (isLoading) return <CarGridSkeleton />
  if (error) return <ErrorMessage message="Failed to load cars" />
  if (!data?.content.length) return <EmptyState message="No cars found" />

  // 6. Render
  return (
    <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {data.content.map(car => (
        <CarCard key={car.id} car={car} />
      ))}
    </div>
  )
}
```

### TypeScript Rules
```typescript
// ALWAYS define types/interfaces — never use 'any'
// BAD
function formatCar(car: any) { ... }

// GOOD
function formatCar(car: CarResponse) { ... }

// Use 'interface' for objects, 'type' for unions/primitives
interface CarResponse {
  id: number
  make: string
  status: CarStatus
}

type CarStatus = 'PENDING_REVIEW' | 'ACTIVE' | 'SOLD' | 'REJECTED'
type FuelType = 'GASOLINE' | 'DIESEL' | 'ELECTRIC' | 'HYBRID' | 'PLUG_IN_HYBRID' | 'LPG' | 'CNG'

// Optional props with ?
interface CarCardProps {
  car: CarResponse
  showDealer?: boolean       // optional
  onFavorite?: () => void    // optional callback
}

// Prefer readonly for props that shouldn't mutate
interface CarFilters {
  readonly make?: string
  readonly priceMin?: number
}
```

### Import Rules
```typescript
// 1. React / Next.js built-ins
import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'

// 2. External libraries
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// 3. Internal — UI components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// 4. Internal — app components
import { CarCard } from '@/components/cars/CarCard'
import { Navbar } from '@/components/layout/Navbar'

// 5. Internal — lib/hooks/types
import { useCars } from '@/hooks/useCars'
import { getCars } from '@/lib/api/cars'
import type { CarResponse } from '@/types/car'

// Always use @/ alias — never relative paths like ../../components
```

### Hooks Rules
```typescript
// Each hook has a single responsibility
// useCars → fetches car list
// useCarDetail → fetches single car + increments view
// useCreateCar → mutation for creating a car

// GOOD — focused hook
export function useCars(filters: CarFilters) {
  return useQuery({
    queryKey: ['cars', filters],
    queryFn: () => getCars(filters),
    staleTime: 1000 * 60 * 5,
  })
}

// GOOD — mutation hook
export function useCreateCar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cars'] })
    },
  })
}

// All custom hooks must start with 'use'
// Custom hooks live in /hooks directory
```

### Component Do's and Don'ts
```typescript
// DO: Use Server Components for data display (better performance + SEO)
// app/cars/[id]/page.tsx
export default async function CarDetailPage({ params }: { params: { id: string } }) {
  const car = await getCarById(Number(params.id))  // server-side fetch
  return <CarDetail car={car} />
}

// DO: Extract repeated JSX into components
// GOOD
{cars.map(car => <CarCard key={car.id} car={car} />)}

// DON'T: Write long JSX inline
{cars.map(car => (
  <div key={car.id}>
    <img ... />
    <h2>...</h2>
    <p>... 30 more lines ...</p>
  </div>
))}

// DO: Always handle loading and error states
const { data, isLoading, error } = useCars(filters)
if (isLoading) return <Skeleton />
if (error) return <Error />

// DON'T: Render nothing while loading
const { data } = useCars(filters)
return <div>{data?.content.map(...)}</div>  // flickery, bad UX

// DO: Use next/image always
<Image src={car.imageUrl} alt={`${car.make} ${car.model}`} width={400} height={300} />

// DON'T: Use plain img tags
<img src={car.imageUrl} />  // no optimization, no lazy loading
```

### Styling Rules
```typescript
// Use Tailwind utility classes only
// Use cn() for conditional classes
import { cn } from '@/lib/utils'

// GOOD
<div className={cn(
  'rounded-lg border bg-white shadow-sm p-4',
  isActive && 'border-blue-500 ring-2 ring-blue-200',
  className  // always accept className as prop
)}>

// BAD — inline styles
<div style={{ backgroundColor: 'white', borderRadius: '8px' }}>

// BAD — plain string concatenation for classes
<div className={`card ${isActive ? 'active' : ''}`}>

// Component variants: use cva() from 'class-variance-authority'
const buttonVariants = cva('base-styles', {
  variants: {
    variant: {
      primary: 'bg-blue-600 text-white hover:bg-blue-700',
      secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
      danger: 'bg-red-600 text-white hover:bg-red-700',
    },
    size: {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2',
      lg: 'px-6 py-3 text-lg',
    }
  }
})
```

### Environment Variable Rules
```typescript
// Server-only variables (never exposed to browser)
process.env.NEXTAUTH_SECRET
process.env.DB_URL

// Public variables (safe to expose to browser, must start with NEXT_PUBLIC_)
process.env.NEXT_PUBLIC_API_URL
process.env.NEXT_PUBLIC_CDN_URL

// NEVER access server-only vars in client components
// NEVER hardcode URLs — always use env vars
```

---

## 4. API Design Standards

### URL Design Rules
```
# Use nouns, not verbs
GET  /api/cars            ✅  (noun)
GET  /api/getCars         ❌  (verb — wrong)

# Use plural nouns for collections
GET  /api/cars            ✅
GET  /api/car             ❌

# Use kebab-case for multi-word resources
GET  /api/car-media       ✅
GET  /api/carMedia        ❌

# Nested resources for relationships
GET  /api/cars/{id}/media          ✅  (media belongs to car)
GET  /api/media?carId={id}         also acceptable

# Use query params for filtering, sorting, pagination
GET  /api/cars?make=Toyota&priceMax=30000&page=0&size=12&sort=price,asc
```

### HTTP Methods
```
GET     → Read data, no side effects. Safe to call multiple times.
POST    → Create a new resource. Returns 201 Created + new resource.
PUT     → Replace a resource completely.
PATCH   → Partial update (change only specific fields).
DELETE  → Delete a resource. Returns 204 No Content.
```

### Response Standards
```json
// Success — single resource
HTTP 200 OK
{ "id": 1, "make": "Toyota", ... }

// Success — created
HTTP 201 Created
{ "id": 5, "make": "BMW", ... }

// Success — paginated list
HTTP 200 OK
{
  "content": [...],
  "page": 0,
  "size": 12,
  "totalElements": 245,
  "totalPages": 21,
  "first": true,
  "last": false
}

// Success — delete
HTTP 204 No Content
(empty body)

// Error — standard format
HTTP 404 Not Found
{
  "status": 404,
  "message": "Car not found: 123",
  "timestamp": "2026-07-04T10:00:00"
}

// Error — validation
HTTP 400 Bad Request
{
  "status": 400,
  "message": "Validation failed",
  "errors": {
    "price": "must be greater than 0",
    "make": "must not be blank"
  }
}
```

### API Versioning Strategy
```
Current: /api/cars              ← No version (v1 implicit)
Future:  /api/v2/cars           ← Only add version when breaking changes needed

Rules:
- Do NOT break existing API without incrementing version
- Support old version for minimum 6 months after new version released
- Document all breaking changes in CHANGELOG
```

---

## 5. Database Standards

### Naming Conventions
```sql
Tables:         snake_case, plural          cars, car_media, users, dealers
Columns:        snake_case                  first_name, fuel_type, created_at
Primary keys:   id (BIGSERIAL)              id BIGSERIAL PRIMARY KEY
Foreign keys:   {table_singular}_id         dealer_id, car_id, buyer_id
Indexes:        idx_{table}_{column}        idx_cars_make, idx_cars_status
Constraints:    uq_{table}_{column}         uq_users_email
Enums (PG):     {table}_{field}_type        car_status_type (optional)
```

### Column Rules
```sql
-- Always include audit columns on every table
created_at  TIMESTAMP NOT NULL DEFAULT NOW()
updated_at  TIMESTAMP NOT NULL DEFAULT NOW()

-- Use appropriate types
BIGSERIAL           for all primary keys (not INT — prevents overflow)
VARCHAR(n)          for strings with known max length
TEXT                for long content (description, bio)
NUMERIC(12, 2)      for money/prices (never FLOAT — precision issues)
BOOLEAN             for true/false
TIMESTAMP           for dates with time (always UTC)
DATE                for date only (birthday, listing date)

-- NOT NULL unless there's a real business reason to allow null
-- Add sensible defaults
status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW'
view_count INTEGER NOT NULL DEFAULT 0
enabled BOOLEAN NOT NULL DEFAULT TRUE
```

### Index Strategy
```sql
-- Always index foreign keys (JPA doesn't do this automatically)
CREATE INDEX idx_cars_dealer_id ON cars(dealer_id);
CREATE INDEX idx_car_media_car_id ON car_media(car_id);
CREATE INDEX idx_inquiries_car_id ON inquiries(car_id);

-- Index columns used in WHERE clauses for search
CREATE INDEX idx_cars_status ON cars(status);
CREATE INDEX idx_cars_make ON cars(make);
CREATE INDEX idx_cars_price ON cars(price);

-- Composite index for common filter combinations
CREATE INDEX idx_cars_status_created ON cars(status, created_at DESC);

-- Never index columns with very low cardinality (boolean, tiny enum)
-- unless used in combination with high-cardinality column
```

### Migration Rules
```
1. Never edit an existing migration file — it will break Flyway
2. Always create a new migration for any schema change
3. Test migrations on a copy of production data before applying
4. Each migration file does ONE logical thing
5. Always include both UP and (if needed) rollback steps in comments
6. Use transactions in migrations where possible
```

---

## 6. Security Checklist

### Authentication & Authorization
- [ ] JWT secret is minimum 256-bit, stored in environment variable or Secrets Manager
- [ ] JWT tokens expire in 24 hours (access) — add refresh tokens for better security
- [ ] All password hashing uses BCrypt with cost factor ≥ 12
- [ ] Passwords never logged or returned in API responses
- [ ] Every protected endpoint has `@PreAuthorize` annotation
- [ ] Ownership checks: dealer can only edit their own listings
- [ ] Admin actions require `ROLE_ADMIN` — never just authentication

### Input Validation & Injection Prevention
- [ ] All request DTOs have Jakarta Validation annotations
- [ ] Spring Data JPA (JPQL/Specification) used — prevents SQL injection
- [ ] Never use string concatenation to build queries
- [ ] File uploads: validate MIME type AND file extension (not just extension)
- [ ] File uploads: check file size before processing
- [ ] HTML not rendered from user input (prevent XSS on frontend)

### API Security
- [ ] CORS: only allow your frontend domain, not `*`
- [ ] Rate limiting on auth endpoints (prevent brute force)
- [ ] Swagger UI disabled in production
- [ ] No stack traces returned to client in production
- [ ] HTTPS enforced in production (HTTP redirects to HTTPS)

### Data Security
- [ ] AWS credentials never in source code
- [ ] `.env` files in `.gitignore`
- [ ] S3 bucket is private — files served only via CloudFront
- [ ] RDS not publicly accessible
- [ ] Security groups: minimal open ports

### Frontend Security
- [ ] No secrets in `NEXT_PUBLIC_` environment variables
- [ ] Auth token stored in `httpOnly` cookie (not localStorage) — prevents XSS token theft
- [ ] Content Security Policy headers
- [ ] Dependencies audited regularly: `npm audit`

---

## 7. Performance Checklist

### Backend
- [ ] `FetchType.LAZY` on all JPA relationships
- [ ] `@Transactional(readOnly = true)` on all read operations
- [ ] Database connection pool configured (HikariCP: `maximum-pool-size=20`)
- [ ] Pagination on all list endpoints (`Pageable`)
- [ ] N+1 queries identified and fixed (use JOIN FETCH where needed)
- [ ] Indexes on all foreign keys and search columns
- [ ] Response compression enabled (`server.compression.enabled=true`)
- [ ] Avoid loading entire entity when only a few fields needed — use projections

### Frontend
- [ ] All images use `next/image` (WebP, lazy load, proper sizing)
- [ ] Heavy components use dynamic imports: `dynamic(() => import(...))`
- [ ] Search input debounced (300ms)
- [ ] TanStack Query cache configured (`staleTime`, `gcTime`)
- [ ] Server Components used for all data-displaying pages
- [ ] Bundle analyzer run before each major release
- [ ] No unused dependencies in `package.json`

### Database
- [ ] EXPLAIN ANALYZE run on slow queries
- [ ] Proper indexes in place
- [ ] Connection pooling configured
- [ ] Avoid SELECT * — select only needed columns in projections
- [ ] Batch inserts/updates instead of individual operations

---

## 8. Logging Standards

### What to Log

| Level | When to Use | Example |
|---|---|---|
| `ERROR` | System failures, unhandled exceptions | DB connection failed, S3 upload failed |
| `WARN` | Unexpected but recoverable | Invalid token received, rate limit hit |
| `INFO` | Important business events | User registered, Car listing created |
| `DEBUG` | Detailed flow (dev only) | Method entered, variable values |

### Log Format
```java
// Always include relevant IDs for traceability
log.info("Car listing created carId={} dealerId={} make={} model={}",
         car.getId(), dealer.getId(), car.getMake(), car.getModel());

log.error("S3 upload failed carId={} filename={} error={}",
          carId, filename, e.getMessage(), e);

log.warn("Invalid JWT token received ip={}", request.getRemoteAddr());
```

### Never Log
```java
log.info("Password: {}", password);        // NEVER — security risk
log.info("JWT token: {}", token);          // NEVER — security risk
log.debug("Full request body: {}", body);  // careful — may contain sensitive data
```

---

## 9. Error Handling Standards

### Backend Exception Hierarchy
```
RuntimeException (base)
    ├── EntityNotFoundException      → HTTP 404
    ├── AccessDeniedException        → HTTP 403
    ├── BadCredentialsException      → HTTP 401
    ├── IllegalArgumentException     → HTTP 400
    ├── BusinessException            → HTTP 400 (custom)
    └── ServiceException             → HTTP 500 (unexpected)
```

### Frontend Error Boundaries
```typescript
// Every major page section should handle its own errors
// Never let one section crash the entire page

// Page-level: app/cars/error.tsx
// Component-level: wrap in <ErrorBoundary> where needed

// API errors: always show user-friendly messages
try {
  await createCar(data)
} catch (error) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message ?? 'Something went wrong'
    toast.error(message)   // show human-readable message
  }
}
```

---

## 10. Code Review Checklist

Before approving a Pull Request, verify:

### General
- [ ] Code does what the PR description says
- [ ] No debugging code left (`console.log`, `System.out.println`, `TODO: remove`)
- [ ] No commented-out code blocks
- [ ] Variable and method names are clear and self-documenting
- [ ] No hardcoded values (URLs, credentials, magic numbers)

### Backend
- [ ] New endpoints have `@PreAuthorize` if they require auth
- [ ] Input validated with Bean Validation annotations
- [ ] Entities never returned directly from controllers (DTOs used)
- [ ] Service methods that read data have `@Transactional(readOnly = true)`
- [ ] Errors throw meaningful exceptions, not returning null
- [ ] New columns have database migration in `db/migration/`
- [ ] Logging added for important operations

### Frontend
- [ ] No TypeScript `any` types introduced
- [ ] No plain `<img>` tags (must use `next/image`)
- [ ] Loading and error states handled in all data-fetching components
- [ ] Forms have proper validation (Zod schema)
- [ ] No hardcoded API URLs (must use env variable)
- [ ] New pages have proper `metadata` export for SEO
- [ ] Components accept and forward `className` prop
- [ ] Accessibility: interactive elements are keyboard-accessible

### Security
- [ ] No secrets or credentials added anywhere in code
- [ ] User input sanitized/validated before use
- [ ] Authorization checks present for user-specific data

### Testing
- [ ] New features have at minimum one test
- [ ] Edge cases covered (empty results, invalid input, unauthorized access)
- [ ] All existing tests still pass
