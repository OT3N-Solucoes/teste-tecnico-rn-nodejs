import { deleteSession, readSession, writeSession, type StoredSession } from '../session/storage';
import { BASE_URL } from './config';
import type { Tokens } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  headers?: Record<string, string>;
}

let session: StoredSession | null = null;
let onSessionExpired: () => void = () => {};

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

export async function restoreSession() {
  session = await readSession();
  return session;
}

export async function startSession(next: StoredSession) {
  session = next;
  await writeSession(next);
}

export async function endSession() {
  session = null;
  await deleteSession();
}

function send(path: string, { method = 'GET', body, headers }: RequestOptions) {
  return fetch(BASE_URL + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function refreshSession(): Promise<boolean> {
  if (!session) return false;
  try {
    const res = await send('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: session.refreshToken },
    });
    if (!res.ok) return false;

    const tokens = (await res.json()) as Tokens;
    await startSession({ ...session, ...tokens });
    return true;
  } catch {
    return false;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options);

  if (res.status === 401 && session) {
    if (await refreshSession()) {
      res = await send(path, options);
    } else {
      await endSession();
      onSessionExpired();
    }
  }

  const payload = await res.json();
  if (!res.ok) {
    throw new ApiError(res.status, payload.error.code, payload.error.message);
  }
  return payload as T;
}
