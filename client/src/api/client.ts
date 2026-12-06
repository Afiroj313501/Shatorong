import type { AuthResponse } from '@shatoronj/shared';
import { useAuthStore } from '../store/useAuthStore';

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const { accessToken } = useAuthStore.getState();
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  let res = await fetch(input, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (res.status === 401) {
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshRes.ok) {
      const data = (await refreshRes.json()) as AuthResponse;
      useAuthStore.getState().setSession(data);
      headers.set('Authorization', `Bearer ${data.accessToken}`);
      res = await fetch(input, {
        ...init,
        headers,
        credentials: 'include',
      });
    } else {
      useAuthStore.getState().clearSession();
    }
  }

  return res;
}
