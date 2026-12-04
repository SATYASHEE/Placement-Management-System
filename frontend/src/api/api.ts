
import { sessionStore } from '@/core/repositories';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

interface ApiOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { auth = true, ...requestOptions } = options;

  const headers = new Headers(requestOptions.headers);

  headers.set('Accept', 'application/json');

  if (requestOptions.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = sessionStore.get()?.token;

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...requestOptions,
      headers,
    });
  } catch {
    throw new Error(
      'Cannot connect to the server. Please make sure Spring Boot is running.'
    );
  }

  const text = await response.text();

  let data: any = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      data?.error ||
      data?.message ||
      data?.details?.join?.(', ') ||
      `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}
