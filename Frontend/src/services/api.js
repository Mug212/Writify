import { useAppStore } from '../store/appStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeaders = (token) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

export const api = {
  async request(endpoint, method = 'GET', body = null, token = null) {
    let response;
    try {
      response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers: getAuthHeaders(token),
        body: body ? JSON.stringify(body) : null,
      });
    } catch {
      throw new Error('Cannot reach the server. Is the backend running?');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // Session expired or invalid: ProtectedRoute then redirects to login
      if (response.status === 401 && token) {
        useAppStore.getState().logout();
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  },
};
