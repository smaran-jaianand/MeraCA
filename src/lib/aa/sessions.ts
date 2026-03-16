import { randomUUID } from 'crypto';

export interface AASession {
  id: string;
  bank: string;
  phone: string;
  status: 'pending_otp' | 'approved';
  createdAt: number;
}

// In-memory session store (server-side singleton across hot-reload in dev via globalThis)
declare global {
  // eslint-disable-next-line no-var
  var __aaSessions: Map<string, AASession> | undefined;
}

const sessions: Map<string, AASession> =
  globalThis.__aaSessions ?? (globalThis.__aaSessions = new Map());

const SESSION_TTL_MS = 10 * 60 * 1000; // 10 minutes

function pruneExpired() {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.createdAt > SESSION_TTL_MS) sessions.delete(id);
  }
}

export function createSession(bank: string, phone: string): AASession {
  pruneExpired();
  const session: AASession = {
    id: randomUUID(),
    bank,
    phone,
    status: 'pending_otp',
    createdAt: Date.now(),
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(id: string): AASession | undefined {
  pruneExpired();
  return sessions.get(id);
}

export function approveSession(id: string): boolean {
  const s = sessions.get(id);
  if (!s) return false;
  s.status = 'approved';
  return true;
}
