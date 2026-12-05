export interface Session {
  token: string;
  accountId: string;
  expiresAt: number;
}

const storageKey = "wallet.jwt";

export function readSession(token: string | null): Session | null {
  if (!token) return null;
  try {
    const { sub, exp } = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof sub !== "string" || typeof exp !== "number" || !Number.isSafeInteger(exp) || exp * 1000 <= Date.now()) {
      return null;
    }
    return { token, accountId: sub, expiresAt: exp * 1000 };
  } catch {
    return null;
  }
}

export function loadSession() {
  try {
    return readSession(sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null) {
  try {
    if (session) sessionStorage.setItem(storageKey, session.token);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Keep the current in-memory session when browser storage is disabled.
  }
}
