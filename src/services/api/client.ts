import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Always bypass mockStore and connect directly to live backend REST API
export const IS_MOCK_FALLBACK_ENABLED = false;

// Create Centralized Axios Instance with HTTP keep-alive connection reuse
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request Interceptor: Attach JWT Bearer Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('SANNIDHI _token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Global 401 handling & transparent retry on transient network/timeout glitches
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as InternalAxiosRequestConfig & { _retryCount?: number };

    // Retry once if request timed out or transient network drop during backend restart
    if (config && (!config._retryCount || config._retryCount < 1)) {
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout') || !error.response) {
        config._retryCount = (config._retryCount || 0) + 1;
        await new Promise((resolve) => setTimeout(resolve, 800));
        return apiClient(config);
      }
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('SANNIDHI _token');
      localStorage.removeItem('SANNIDHI _user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
