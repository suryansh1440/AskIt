import apiClient from "./apiClient";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
}

export interface AuthMessageResponse {
  message: string;
}

/**
 * Register a new user. The backend automatically sets the HttpOnly session cookie.
 */
export async function registerUser(
  email: string,
  password: string,
  full_name?: string
): Promise<User> {
  const { data } = await apiClient.post<User>("/auth/register", {
    email,
    password,
    full_name: full_name || undefined,
  });
  return data;
}

/**
 * Log in an existing user. The backend automatically sets the HttpOnly session cookie.
 */
export async function loginUser(
  email: string,
  password: string
): Promise<User> {
  const { data } = await apiClient.post<User>("/auth/login", {
    email,
    password,
  });
  return data;
}

/**
 * Get the currently logged-in user profile using the HttpOnly session cookie.
 */
export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>("/auth/me");
  return data;
}

/**
 * Log out user and instruct the backend to clear the HttpOnly session cookie.
 */
export async function logoutUser(): Promise<void> {
  await apiClient.post<AuthMessageResponse>("/auth/logout");
}
