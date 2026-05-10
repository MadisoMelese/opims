import axios from 'axios';

// In dev, Vite proxies /api → localhost:5000 (vite.config.js)
// In production (Vercel), VITE_API_URL must be set to the Render backend URL
// e.g. https://opims-backend.onrender.com
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('opims_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('opims_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
