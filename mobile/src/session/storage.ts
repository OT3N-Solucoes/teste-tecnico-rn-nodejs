import * as SecureStore from 'expo-secure-store';
import type { Driver, Tokens } from '../api/types';

const KEY = 'rotacerta.session';

export interface StoredSession extends Tokens {
  driver: Driver;
}

export async function readSession(): Promise<StoredSession | null> {
  const raw = await SecureStore.getItemAsync(KEY);
  return raw ? (JSON.parse(raw) as StoredSession) : null;
}

export async function writeSession(session: StoredSession) {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
}

export async function deleteSession() {
  await SecureStore.deleteItemAsync(KEY);
}
