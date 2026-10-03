# STEP-03 — Frontend Auth (Next.js + Zustand + Login/Register UI + HttpOnly Cookies)

---

## ✅ Status: Completed

- ✅ Project structure created (STEP-01)
- ✅ Docker running (Postgres on 5433, Redis on 6379, MinIO on 9000)
- ✅ Backend Auth & HttpOnly Cookies verified (STEP-02)
- ✅ Axios API client with `withCredentials: true` ([lib/apiClient.ts](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/lib/apiClient.ts))
- ✅ Auth service client wrappers ([lib/auth.ts](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/lib/auth.ts))
- ✅ Global Zustand Store ([store/useAuthStore.ts](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/store/useAuthStore.ts))
- ✅ `useAuth` hook ([hooks/useAuth.ts](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/hooks/useAuth.ts))
- ✅ Auth Initializer component ([components/auth/AuthInitializer.tsx](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/components/auth/AuthInitializer.tsx))
- ✅ Modern Dark UI Auth Components ([LoginForm.tsx](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/components/auth/LoginForm.tsx), [RegisterForm.tsx](file:///c:/Users/surya/Desktop/Projects/AskIt/frontend/src/components/auth/RegisterForm.tsx))
- ✅ Pages created & compiled: `/login`, `/register`, `/dashboard`, `/`
- ✅ Production build verified with TypeScript (`npm run build` passed in 1.6s)

---

## 🎯 Goal
Build the Login and Register pages in Next.js using Zustand for state management.
After this step, a user can open the browser and:
1. Visit `/register` → fill the form → get logged in via HttpOnly cookie
2. Visit `/login` → fill the form → get logged in via HttpOnly cookie
3. Be redirected to `/dashboard` after login
4. View verified user profile and sign out seamlessly

---

## 📐 Design (Zustand Global State + OOP)

### Key principle: Separation of Concerns

```
UI Components (LoginForm / RegisterForm / Dashboard)
      ↓
Zustand Store (store/useAuthStore.ts — reactive global state without React Context re-render bloat)
      ↓
apiClient (lib/apiClient.ts — handles HTTP requests with withCredentials: true)
      ↓
FastAPI Backend (app/api/auth.py — verifies sessions via HttpOnly cookies)
```

### What we build

```
store/
  useAuthStore.ts    ← Zustand store managing user profile & loading state

hooks/
  useAuth.ts         ← clean hook to consume auth state anywhere

lib/
  apiClient.ts       ← axios instance with withCredentials: true
  auth.ts            ← register() / login() / logout() / getCurrentUser()

components/auth/
  AuthInitializer.tsx ← hydrates session on mount
  LoginForm.tsx
  RegisterForm.tsx

app/
  (auth)/
    login/page.tsx
    register/page.tsx
  dashboard/page.tsx
```

---

## 📁 Files Created

```
frontend/
├── src/
│   ├── lib/
│   │   ├── apiClient.ts
│   │   └── auth.ts
│   │
│   ├── store/
│   │   └── useAuthStore.ts    ← Zustand global store
│   │
│   ├── hooks/
│   │   └── useAuth.ts
│   │
│   ├── components/
│   │   └── auth/
│   │       ├── AuthInitializer.tsx
│   │       ├── LoginForm.tsx
│   │       └── RegisterForm.tsx
│   │
│   └── app/
│       ├── layout.tsx
│       ├── (auth)/
│       │   ├── login/
│       │   │   └── page.tsx
│       │   └── register/
│       │       └── page.tsx
│       └── dashboard/
│           └── page.tsx
```

---

## 🔨 Implementation

### Step 3.1 — Install dependencies

```bash
cd frontend
npm install axios
```

---

### Step 3.2 — API client `lib/apiClient.ts`

```typescript
import axios from "axios";

// Single axios instance used throughout the app
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

// Automatically attach JWT token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("askit_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
```

---

### Step 3.3 — Auth functions `lib/auth.ts`

```typescript
import apiClient from "./apiClient";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export async function registerUser(
  email: string,
  password: string,
  full_name?: string
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/register", {
    email,
    password,
    full_name,
  });
  return data;
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", {
    email,
    password,
  });
  return data;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>("/auth/me");
  return data;
}
```

---

### Step 3.4 — Auth context `context/AuthContext.tsx`

```typescript
"use client";

import React, { createContext, useState, useEffect, useCallback } from "react";
import { User, getCurrentUser } from "@/lib/auth";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setToken: (token: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  setToken: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setToken = useCallback((newToken: string) => {
    localStorage.setItem("askit_token", newToken);
    setTokenState(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("askit_token");
    setTokenState(null);
    setUser(null);
  }, []);

  // On app load, check if there's a saved token and fetch user
  useEffect(() => {
    const savedToken = localStorage.getItem("askit_token");
    if (savedToken) {
      setTokenState(savedToken);
      getCurrentUser()
        .then(setUser)
        .catch(logout) // token expired or invalid
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [logout]);

  // When token changes, reload user profile
  useEffect(() => {
    if (token) {
      getCurrentUser().then(setUser).catch(logout);
    }
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, setToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

### Step 3.5 — useAuth hook `hooks/useAuth.ts`

```typescript
import { useContext } from "react";
import { AuthContext } from "@/context/AuthContext";

/**
 * Clean hook to access auth state anywhere in the app.
 * Usage: const { user, logout } = useAuth();
 */
export function useAuth() {
  return useContext(AuthContext);
}
```

---

### Step 3.6 — Register form `components/auth/RegisterForm.tsx`

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerUser } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

export default function RegisterForm() {
  const router = useRouter();
  const { setToken } = useAuth();
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await registerUser(form.email, form.password, form.full_name);
      setToken(result.access_token);
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full max-w-sm">
      <h1 className="text-2xl font-bold text-center">Create Account</h1>

      {error && <p className="text-red-500 text-sm text-center">{error}</p>}

      <input
        type="text"
        placeholder="Full Name"
        value={form.full_name}
        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        className="border rounded-lg px-4 py-2"
      />
      <input
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="border rounded-lg px-4 py-2"
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        className="border rounded-lg px-4 py-2"
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="bg-blue-600 text-white rounded-lg py-2 font-semibold hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Creating account..." : "Register"}
      </button>
      <p className="text-sm text-center">
        Already have an account?{" "}
        <a href="/login" className="text-blue-600 underline">Log in</a>
      </p>
    </form>
  );
}
```

---

### Step 3.7 — Login form `components/auth/LoginForm.tsx`

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginUser } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

export default function LoginForm() {
  const router = useRouter();
  const { setToken } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await loginUser(form.email, form.password);
      setToken(result.access_token);
      router.push("/dashboard");
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full max-w-sm">
      <h1 className="text-2xl font-bold text-center">Welcome back</h1>

      {error && <p className="text-red-500 text-sm text-center">{error}</p>}

      <input
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="border rounded-lg px-4 py-2"
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        className="border rounded-lg px-4 py-2"
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="bg-blue-600 text-white rounded-lg py-2 font-semibold hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Logging in..." : "Log In"}
      </button>
      <p className="text-sm text-center">
        No account?{" "}
        <a href="/register" className="text-blue-600 underline">Register</a>
      </p>
    </form>
  );
}
```

---

### Step 3.8 — Pages

**`app/(auth)/login/page.tsx`**:
```typescript
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <LoginForm />
    </main>
  );
}
```

**`app/(auth)/register/page.tsx`**:
```typescript
import RegisterForm from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <RegisterForm />
    </main>
  );
}
```

**`app/dashboard/page.tsx`** (protected stub):
```typescript
"use client";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  if (isLoading) return <p>Loading...</p>;

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Welcome, {user?.full_name || user?.email}!</h1>
      <p className="mt-2 text-gray-500">Your data analytics workspace.</p>
      <button onClick={logout} className="mt-4 text-red-500 underline">Logout</button>
    </main>
  );
}
```

---

### Step 3.9 — Wrap app with `AuthProvider` in `layout.tsx`

```typescript
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
```

---

## ✔️ Verification

| Check | Expected |
|---|---|
| Visit `localhost:3000/register` | Form shows up |
| Fill form and submit | Redirects to `/dashboard` |
| Dashboard shows your name | ✅ |
| Refresh dashboard | Still logged in (token persists) |
| Click Logout | Redirects to `/login` |
| Visit `localhost:3000/login` | Login form shows |
| Login with same credentials | Works, redirects to dashboard |
| Open `/dashboard` with no token | Redirects to `/login` |

---

## 📝 Notes
- The `AuthProvider` wraps the entire app so every page can access user state.
- `localStorage` stores the token — fine for MVP. In production, use `HttpOnly` cookies for better security.
- The dashboard redirect logic in step 3.8 will move to a `middleware.ts` in a later step (more robust).
- From Step 04 onwards, every new page will use `useAuth()` to check the current user.
