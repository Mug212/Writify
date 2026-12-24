import { useAppStore } from '../store/appStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeaders = (token: string | null) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

export const api = {
  // T describes the expected response; the server's data is not checked at runtime
  async request<T = any>(
    endpoint: string,
    method = 'GET',
    body: unknown = null,
    token: string | null = null
  ): Promise<T> {
    let response: Response;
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
        useAppStore.getState().logout('Your session has expired. Please sign in again.');
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  },
};

export interface SummarizeRequest {
  text: string;
}

export interface SummarizeResponse {
  summary: string;
  credits: number;
  requestId: string;
}

export const summarizeText = (body: SummarizeRequest, token: string | null) =>
  api.request<SummarizeResponse>('/ai/summarize', 'POST', body, token);

export const getAccount = (token: string | null) =>
  api.request<{ user: { credits: number } }>('/auth/me', 'GET', null, token);
