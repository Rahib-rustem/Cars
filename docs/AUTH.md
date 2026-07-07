# Authentication Guide

Three user types, three different login flows. Buyers use phone OTP, dealers use email + password, admins use email + password on a separate login page.

---

## 1. User Types & Auth Methods

| User | Login | Registration |
|---|---|---|
| **Buyer** | Phone OTP (no password) | Phone number → SMS code → name (optional) |
| **Dealer** | Email + Password | Full form + email verify + optional phone verify |
| **Admin** | Email + Password | Created manually by super admin only |

---

## 2. Buyer Auth — Phone OTP

### Why Phone OTP
- Standard in the Azerbaijan market (banking apps, Tap.az, ride-sharing all use it)
- Zero friction — no password to forget
- Phone number = natural identity for local users

### Registration + Login Flow (same screen)

```
1. User enters phone number (+994 XX XXX XX XX)
2. System checks: existing account? → log in flow
                  new account?      → registration flow
3. Send 6-digit SMS code (expires in 2 minutes, max 3 attempts)
4. User enters code → authenticated
5. If new account: ask for first name (1 optional field)
6. JWT issued → stored in httpOnly cookie
```

### OTP Rules
- Code: 6 digits, cryptographically random
- Expiry: 2 minutes
- Max attempts: 3 (then block that OTP, user must request new one)
- Resend cooldown: 60 seconds
- Max OTP requests per phone per day: 10 (anti-spam)

### Database

```sql
CREATE TABLE otp_codes (
  id          BIGSERIAL PRIMARY KEY,
  phone       VARCHAR(20) NOT NULL,
  code        VARCHAR(6)  NOT NULL,
  expires_at  TIMESTAMP   NOT NULL,
  attempts    INTEGER DEFAULT 0,
  used        BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_otp_phone ON otp_codes(phone);
```

---

## 3. Dealer Auth — Email + Password

### Registration Flow

```
1. Click "Register as Dealer" (or "List Your Car → I'm a Dealer")
2. Fill form:
   - Company name (required)
   - Email address (required)
   - Password (min 8 chars, at least 1 number)
   - Phone number (required — for buyer inquiries and SMS)
3. Submit → email verification link sent
4. Click email link → email verified
5. Dashboard unlocked — Tier 1 dealer immediately
6. Optional: verify phone (SMS OTP) → "Phone Verified" badge on profile
```

### Login Flow

```
1. Email + password
2. If credentials valid → JWT issued
3. If email not verified → error: "Please verify your email first"
4. If account disabled → error: "Account disabled. Contact support."
```

### Password Reset

```
1. "Forgot password" → enter email
2. Reset link sent (expires in 1 hour)
3. Click link → enter new password + confirm
4. All existing JWT tokens invalidated (token version bump)
```

---

## 4. Admin Auth — Email + Password

### Separate Login Page: `/admin/login`

- No "Register" link — admin accounts created only by super admin
- Email + password → JWT with role=ADMIN and permissions array
- Session stored in localStorage (admin panel is a SPA)
- Token expiry: 8 hours (work day)
- No "Remember me" — security first

### Admin Account Creation (super admin only)

```
Admin Panel → Users → Create Admin
- Email
- Temporary password (force change on first login)
- Permissions: select from permission list
- isSuperAdmin: toggle (super admin only)
```

---

## 5. JWT Structure

```json
{
  "sub": "42",
  "email": "dealer@example.com",
  "role": "DEALER",
  "dealerVerified": true,
  "permissions": [],
  "tokenVersion": 3,
  "iat": 1751641200,
  "exp": 1751727600
}
```

For admins, `permissions` array is populated:
```json
{
  "role": "ADMIN",
  "isSuperAdmin": false,
  "permissions": ["cars.read", "cars.manage", "moderation.manage", "statistics.read"]
}
```

### Token Expiry
| Role | Access Token | Refresh Token |
|---|---|---|
| Buyer | 7 days | 30 days |
| Dealer | 24 hours | 14 days |
| Admin | 8 hours | None (re-login required) |

---

## 6. Frontend Auth Flow

### Public App (Next.js)

**Buyers:**
- NextAuth.js with custom `CredentialsProvider` for phone OTP
- Session stored as httpOnly cookie (NextAuth default)
- `session.user`: `{ id, phone, firstName, role: 'BUYER' }`

**Dealers:**
- NextAuth.js with `CredentialsProvider` for email + password
- `session.user`: `{ id, email, companyName, role: 'DEALER', dealerVerified }`

**Auth guard for dashboard:**
```typescript
// middleware.ts (Next.js)
export function middleware(request: NextRequest) {
  const session = getToken({ req: request })
  if (!session && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect('/login?callbackUrl=' + request.nextUrl.pathname)
  }
}
```

### Registration Entry Points

```
Homepage header:
  [ Sign In / Register ▼ ]
    ├── I'm looking for a car   → phone number screen (buyer)
    └── I want to list cars     → dealer registration form

/login    → universal login (detects buyer vs dealer by input: phone vs email)
/register → splits into buyer/dealer paths immediately
```

### Admin Panel (React SPA)

- Token stored in `localStorage` under key `adminToken`
- On app load: check token → `GET /api/auth/me` → bootstrap Redux auth state
- If 401: clear token, redirect to `/admin/login`
- Token auto-refreshed 10 minutes before expiry

---

## 7. Backend Implementation

### Spring Security Config

```java
// Three filter chains, ordered by priority:

// Chain 1: Admin routes — strictest
@Order(1)
/api/admin/** → requires ADMIN role + permissions check

// Chain 2: Dealer routes — requires authentication
@Order(2)
/api/dashboard/** → requires DEALER or ADMIN role

// Chain 3: Public routes — optional auth
@Order(3)
/api/cars/**, /api/dealers/** → permitAll (auth enriches response but not required)
```

### Phone OTP Endpoints

```
POST /api/auth/otp/request    body: { phone }         → sends SMS
POST /api/auth/otp/verify     body: { phone, code }   → returns JWT
```

### Dealer Auth Endpoints

```
POST /api/auth/register       body: { companyName, email, password, phone }
POST /api/auth/login          body: { email, password }  → returns JWT
POST /api/auth/forgot-password  body: { email }
POST /api/auth/reset-password   body: { token, newPassword }
POST /api/auth/verify-email     body: { token }
POST /api/auth/verify-phone     body: { code }   (dealer phone OTP)
```

### Common Endpoints

```
GET  /api/auth/me             → current user (all roles)
POST /api/auth/refresh        → exchange refresh token for new access token
POST /api/auth/logout         → invalidate refresh token
```

---

## 8. SMS Provider

**Primary: AWS SNS**
- Cost: ~$0.05–0.07/SMS to Azerbaijani numbers (+994)
- Configured via `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- No additional library — AWS SDK already used for S3

**Fallback: Direct carrier integration** (future — for lower cost at scale)

---

## 9. Security Rules

- Passwords hashed with BCrypt (strength 12)
- JWT signed with RS256 (asymmetric — public key can be shared, private key never leaves backend)
- OTP codes never logged — only hashed version stored in DB
- Rate limiting on all auth endpoints:
  - `/api/auth/otp/request`: 10/hour per IP
  - `/api/auth/login`: 10/hour per IP + 5/hour per email
  - `/api/auth/reset-password`: 3/hour per email
- Account lockout: 10 consecutive failed logins → lock for 30 minutes
- All auth events logged to `auth_audit_log` table (login, logout, password reset, OTP request)
