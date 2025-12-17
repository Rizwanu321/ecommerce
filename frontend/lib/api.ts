import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Public endpoints that don't require authentication
const PUBLIC_ENDPOINTS = [
  "/cart/check-stock",
  "/products",
  "/categories",
  "/carousel",
  "/payment/webhook",
  "/settings/store/public",
];

// Function to safely get auth store (lazy import to avoid circular dependency)
const getAuthStore = () => {
  // Dynamic import inside function to break circular dependency
  const { useAuthStore } = require("@/store/auth.store");
  return useAuthStore;
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = getAuthStore().getState().token;

    // Check if this is a public endpoint
    const isPublicEndpoint = PUBLIC_ENDPOINTS.some((endpoint) =>
      config.url?.includes(endpoint)
    );

    // Only add auth header for protected routes
    if (token && !isPublicEndpoint && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor with selective retry logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const authStore = getAuthStore().getState();

    // Check if this is a public endpoint
    const isPublicEndpoint = PUBLIC_ENDPOINTS.some((endpoint) =>
      originalRequest.url?.includes(endpoint)
    );

    // Handle 401 errors only for authenticated routes
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== "/auth/refresh" &&
      authStore.token &&
      !isPublicEndpoint
    ) {
      originalRequest._retry = true;

      // Try to refresh token
      if (authStore.token) {
        try {
          const { data } = await api.post("/auth/refresh");
          authStore.setAuth(data.user, data.token);
          originalRequest.headers.Authorization = `Bearer ${data.token}`;
          return api(originalRequest);
        } catch (refreshError) {
          authStore.logout();
          return Promise.reject(error);
        }
      }
    }

    return Promise.reject(error);
  }
);
