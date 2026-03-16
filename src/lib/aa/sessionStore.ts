/**
 * In-memory session store for AA consent flow.
 * Sessions expire after 15 minutes.
 */

export type BankCode = 'HDFC' | 'ICICI' | 'SBI' | 'AXIS';
export type SessionStatus = 'pending_otp' | 'verified' | 'data_fetched';

export interface AASession {
  id: string;
  bank: BankCode;
  phone: string;
  status: SessionStatus;
  createdAt: number;
}

const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes

// Module-level store — persists for the lifetime of the server process
const sessions = new Map<string, AASession>();

function purgeExpired(): void {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}

export function createSession(bank: BankCode, phone: string): AASession {
  purgeExpired();
  const id = crypto.randomUUID();
  const session: AASession = { id, bank, phone, status: 'pending_otp', createdAt: Date.now() };
  sessions.set(id, session);
  return session;
}

export function getSession(id: string): AASession | null {
  purgeExpired();
  const session = sessions.get(id);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(id);
    return null;
  }
  return session;
}

export function updateSessionStatus(id: string, status: SessionStatus): boolean {
  const session = sessions.get(id);
  if (!session) return false;
  session.status = status;
  return true;
}
