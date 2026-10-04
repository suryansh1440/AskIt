import axios from "axios";

/**
 * Global Axios instance for AskIt frontend.
 * Configured with `withCredentials: true` to seamlessly pass and receive
 * secure HttpOnly cookies across Next.js and the FastAPI backend.
 */
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Enables browser to send and receive HttpOnly cookies
});

export default apiClient;
