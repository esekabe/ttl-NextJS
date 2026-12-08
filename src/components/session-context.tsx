'use client';

import { createContext, useContext, type ReactNode } from 'react';

import type { SessionUser } from '@/lib/types';

// Usuario de la sesión actual para los Client Components. Lo resuelve el servidor desde la cookie httpOnly.
const SessionContext = createContext<SessionUser | null>(null);

export function SessionProvider({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useSessionUser(): SessionUser | null {
  return useContext(SessionContext);
}
