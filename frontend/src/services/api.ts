import axios, { AxiosError } from 'axios';
import type { HealthResponse, StyleInfo } from '../types';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export function extractApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<{ detail?: string | Array<{ msg?: string }> }>;
    if (axiosErr.code === 'ECONNABORTED') {
      return 'Request timed out. Try a smaller image or lower resolution.';
    }
    if (!axiosErr.response) {
      return 'Cannot reach the ASCII Studio backend. Make sure the FastAPI server is running on port 8000.';
    }
    const detail = axiosErr.response.data?.detail;
    if (typeof detail === 'string') {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((d) => d.msg || 'Invalid input').join('; ');
    }
    return `Request failed with status ${axiosErr.response.status}.`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'An unexpected error occurred.';
}

export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await apiClient.get<HealthResponse>('/api/health');
  return res.data;
}

export async function fetchStyles(): Promise<StyleInfo[]> {
  const res = await apiClient.get<StyleInfo[]>('/api/styles');
  return res.data;
}
