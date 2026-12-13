// src/services/api.js — Shared Axios client using HttpOnly cookie auth (withCredentials) and 401 session redirect
import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = String(error.config?.url || '');
    const isAuthProbe = reqUrl.includes('/auth/me') || reqUrl.includes('/auth/login');
    if (
      error.response?.status === 401 &&
      !isAuthProbe &&
      window.location.pathname !== '/auth'
    ) {
      window.location.href = '/auth';
    }
    // Reject original error object so full error metadata remains intact for frontend catch blocks
    return Promise.reject(error);
  }
);

export default API;