# 📖 AskIt — API Reference

> **Base URL**: `http://localhost:8000` &nbsp;|&nbsp; **Swagger Docs**: [`/docs`](http://localhost:8000/docs) &nbsp;|&nbsp; **ReDoc**: [`/redoc`](http://localhost:8000/redoc)

---

## 🔐 Auth Mechanism
- **Primary**: `HttpOnly` cookie (`access_token`, `SameSite=Lax`, `Path=/`, 7 days expiry).
- **Fallback**: `Authorization: Bearer <token>` header (for Postman / API clients).
- **Frontend Fetch**: Always pass `{ credentials: "include" }`.

---

## 📋 Endpoints Overview

| Method | Endpoint | Auth | Description | Status |
|---|---|:---:|---|:---:|
| `GET` | `/health` | ❌ | Server health check | `200` |
| `POST` | `/auth/register` | ❌ | Create account + set session cookie | `201`, `400` |
| `POST` | `/auth/login` | ❌ | Login + set session cookie | `200`, `401` |
| `POST` | `/auth/logout` | ❌ | Clear session cookie | `200` |
| `GET` | `/auth/me` | ✅ | Get profile of logged-in user | `200`, `401` |
| `POST` | `/datasets/upload` | ✅ | Upload Excel/CSV dataset (max 100MB) | `201`, `400`, `413` |
| `GET` | `/datasets` | ✅ | List current user datasets | `200`, `401` |
| `GET` | `/datasets/{id}` | ✅ | Get dataset detail & presigned download URL | `200`, `404` |
| `DELETE` | `/datasets/{id}` | ✅ | Delete dataset record & raw storage object | `200`, `404` |

---

## 🚀 Endpoints

### 1. `GET /health`
```json
// Response 200 OK
{ "status": "ok", "app": "AskIt" }
```

---

### 2. `POST /auth/register`
Creates a user and sets the `access_token` HttpOnly cookie.

```json
// Request Body
{
  "email": "user@example.com",
  "password": "Password123!",       // min 8 chars
  "full_name": "Alex Johnson"       // optional
}

// Response 201 Created (+ Set-Cookie: access_token=...)
{
  "id": "7103eb98-7e13-4be1-b1c0-fd07994d0e65",
  "email": "user@example.com",
  "full_name": "Alex Johnson",
  "is_active": true
}

// Error 400 Bad Request
{ "detail": "Email already registered" }
```

---

### 3. `POST /auth/login`
Authenticates credentials and sets the `access_token` HttpOnly cookie.

```json
// Request Body
{
  "email": "user@example.com",
  "password": "Password123!"
}

// Response 200 OK (+ Set-Cookie: access_token=...)
{
  "id": "7103eb98-7e13-4be1-b1c0-fd07994d0e65",
  "email": "user@example.com",
  "full_name": "Alex Johnson",
  "is_active": true
}

// Error 401 Unauthorized
{ "detail": "Invalid email or password" }
```

---

### 4. `POST /auth/logout`
Deletes the `access_token` session cookie.

```json
// Response 200 OK (+ Clears Cookie)
{ "message": "Logged out successfully" }
```

---

### 5. `GET /auth/me`
Protected route. Validates the `access_token` cookie or Bearer token.

```json
// Response 200 OK
{
  "id": "7103eb98-7e13-4be1-b1c0-fd07994d0e65",
  "email": "user@example.com",
  "full_name": "Alex Johnson",
  "is_active": true
}

// Error 401 Unauthorized (missing or expired session)
{ "detail": "Not authenticated. Provide a valid session cookie or Bearer token." }
```

---

### 6. `POST /datasets/upload`
Upload a `.xlsx`, `.xls`, or `.csv` file (multipart form data, max 100MB).

```json
// Form Data: file: <binary>
// Response 201 Created
{
  "id": "9e9fef56-c887-4c7a-aa6d-4ccd67db7d25",
  "name": "sales_data",
  "original_filename": "sales_data.csv",
  "file_type": "csv",
  "size_bytes": 75,
  "status": "uploaded",
  "created_at": "2026-10-03T05:59:22.807843Z"
}
```

---

### 7. `GET /datasets`
List all datasets owned by the logged-in user.

```json
// Response 200 OK
[
  {
    "id": "9e9fef56-c887-4c7a-aa6d-4ccd67db7d25",
    "name": "sales_data",
    "original_filename": "sales_data.csv",
    "file_type": "csv",
    "size_bytes": 75,
    "status": "uploaded",
    "created_at": "2026-10-03T05:59:22.807843Z"
  }
]
```

---

### 8. `GET /datasets/{id}`
Get dataset details including a 1-hour presigned download URL.

```json
// Response 200 OK
{
  "id": "9e9fef56-c887-4c7a-aa6d-4ccd67db7d25",
  "name": "sales_data",
  "original_filename": "sales_data.csv",
  "file_type": "csv",
  "size_bytes": 75,
  "status": "uploaded",
  "created_at": "2026-10-03T05:59:22.807843Z",
  "file_key": "users/.../sales_data.csv",
  "download_url": "http://localhost:9000/askit-files/..."
}
```

---

### 9. `DELETE /datasets/{id}`
Delete a dataset record and remove the raw file from storage.

```json
// Response 200 OK
{ "message": "Dataset deleted successfully" }
```

---

## 🧪 Quick cURL Test

```bash
# Register
curl -i -X POST http://localhost:8000/auth/register -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email":"test@askit.com","password":"Password123!","full_name":"Test User"}'

# Get Me (via cookie)
curl -i http://localhost:8000/auth/me -b cookies.txt

# Logout
curl -i -X POST http://localhost:8000/auth/logout -b cookies.txt -c cookies.txt
```
