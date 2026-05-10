import axios from 'axios';

const visitorApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach visitor JWT on every request
visitorApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('opims_visitor_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401 — clear the token but DO NOT hard-navigate.
// The component that made the call will handle the error and show a message.
visitorApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('opims_visitor_token');
      // Let the calling component handle the error — no page redirect
    }
    return Promise.reject(err);
  }
);

export default visitorApi;
