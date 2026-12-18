import axios from 'axios';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'arms_auth_token';
export const USER_STORAGE_KEY = 'arms_auth_user';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export function normalizeApiError(error) {
  if (!error.response) {
    return {
      status: 0,
      message: 'Unable to reach the backend server. Please verify your network connection and backend URL.',
      validationErrors: null,
      isNetworkError: true
    };
  }

  const { status, data } = error.response;
  const backendMessage = data?.message;
  const validationErrors = data?.validationErrors || null;

  let fallbackMessage = 'An unexpected error occurred.';
  if (status === 400) fallbackMessage = 'Invalid request data. Please check your inputs.';
  else if (status === 401) fallbackMessage = 'Your session has expired or credentials are invalid.';
  else if (status === 403) fallbackMessage = 'Access denied. You do not have permission for this action.';
  else if (status === 404) fallbackMessage = 'The requested resource was not found.';
  else if (status === 409) fallbackMessage = 'A conflicting record already exists.';
  else if (status >= 500) fallbackMessage = 'Internal server error. Please try again shortly.';

  return {
    status,
    message: backendMessage || fallbackMessage,
    validationErrors,
    isNetworkError: false
  };
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');

    if (normalized.status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('arms:session-expired', { detail: normalized.message }));
    }

    return Promise.reject({
      ...error,
      normalized
    });
  }
);

export default axiosClient;
