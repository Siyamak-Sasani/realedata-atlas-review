# Backend Requirements: httpOnly Cookie Authentication

## Overview

This document outlines the backend changes required to migrate from localStorage JWT storage to httpOnly cookies for improved security.

## Why httpOnly Cookies?

| Vulnerability | localStorage | httpOnly Cookie |
|--------------|--------------|-----------------|
| XSS Attack | ❌ Vulnerable (JS can read token) | ✅ Protected (JS cannot access) |
| CSRF Attack | ✅ Protected | ⚠️ Needs SameSite + CSRF token |
| Token Theft | ❌ Easy via console/XSS | ✅ Much harder |

## Required Backend Changes

### 1. Login Endpoint (`POST /api/v1/admin/login`)

**Current Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer"
}
```

**New Response:**
```json
{
  "success": true,
  "message": "Login successful"
}
```

**Plus Set-Cookie Header:**
```
Set-Cookie: auth_token=eyJhbGciOiJIUzI1NiIs...; 
  HttpOnly; 
  Secure; 
  SameSite=Strict; 
  Path=/api; 
  Max-Age=86400
```

### 2. Logout Endpoint (`POST /api/v1/admin/logout`)

**Response Headers:**
```
Set-Cookie: auth_token=; 
  HttpOnly; 
  Secure; 
  SameSite=Strict; 
  Path=/api; 
  Max-Age=0
```

### 3. Auth Check Endpoint (`GET /api/v1/admin/auth/check`)

**New Endpoint Required**

Returns current auth status (reads cookie):
```json
{
  "authenticated": true,
  "user": {
    "role": "admin"
  }
}
```

Or if not authenticated:
```json
{
  "authenticated": false
}
```

### 4. All Protected Endpoints

**Change:** Read JWT from cookie instead of Authorization header

**FastAPI Example:**
```python
from fastapi import Cookie, HTTPException

async def get_current_user(auth_token: str = Cookie(None)):
    if not auth_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    # Verify JWT...
```

### 5. CORS Configuration

**Required for credentials:**
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://realedata.ai"],  # NOT "*"
    allow_credentials=True,  # Required for cookies
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## Cookie Configuration Details

| Attribute | Value | Purpose |
|-----------|-------|---------|
| `HttpOnly` | true | Prevents JavaScript access |
| `Secure` | true | Only sent over HTTPS |
| `SameSite` | Strict | Prevents CSRF |
| `Path` | /api | Only sent to API routes |
| `Max-Age` | 86400 | 24 hour expiration |

## WebSocket Authentication

WebSockets cannot automatically send httpOnly cookies. Options:

1. **Token in Query (Current):** Keep using `?token=` for WS connections
2. **Session ID:** Use a separate session ID for WS
3. **One-Time Token:** Generate short-lived token for WS connection

**Recommendation:** Keep current WS auth via query param, but use short-lived tokens.

## Migration Plan

### Phase 1: Backend Preparation
- [ ] Add `/auth/check` endpoint
- [ ] Add `/logout` endpoint with cookie clearing
- [ ] Update login to set cookie (keep JSON response for now)
- [ ] Support both cookie and header auth during transition

### Phase 2: Frontend Migration
- [ ] Update frontend to use `credentials: 'include'`
- [ ] Remove localStorage token storage
- [ ] Update auth state to use `/auth/check` endpoint

### Phase 3: Cleanup
- [ ] Remove Authorization header support from backend
- [ ] Remove token from login JSON response
- [ ] Update all documentation

## Testing Checklist

- [ ] Login sets httpOnly cookie
- [ ] Cookie not accessible via `document.cookie`
- [ ] API requests include cookie automatically
- [ ] 401 clears cookie and redirects
- [ ] Logout clears cookie
- [ ] CORS works with credentials
- [ ] WebSocket auth still works

## Questions for Backend Team

1. What's the timeline for implementing these changes?
2. Can we support both auth methods during transition?
3. How should WebSocket authentication be handled?
4. Are there any rate limiting considerations for `/auth/check`?

---

**Frontend Status:** Ready to migrate when backend is ready
**Contact:** Update TEAM_SYNC.md when backend changes are deployed
