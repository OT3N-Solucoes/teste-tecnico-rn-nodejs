import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { endSession, restoreSession, setSessionExpiredHandler, startSession } from '../api/client';
import * as api from '../api/endpoints';
import type { Driver } from '../api/types';

interface SessionValue {
  driver: Driver | null;
  loading: boolean;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSessionExpiredHandler(() => setDriver(null));
    restoreSession()
      .then((session) => setDriver(session?.driver ?? null))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const session = await api.login(email, password);
    await startSession(session);
    setDriver(session.driver);
  }, []);

  const signOut = useCallback(async () => {
    await endSession();
    setDriver(null);
  }, []);

  const value = useMemo(() => ({ driver, loading, signIn, signOut }), [driver, loading, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession precisa estar dentro de SessionProvider');
  return value;
}
