import { useCallback, useEffect, useState } from "react";
import { AuthScreen } from "@/components/auth-screen";
import { WalletScreen } from "@/components/wallet-screen";
import { loadSession, saveSession, type Session } from "@/lib/session";

export function App() {
  const [session, setSession] = useState(loadSession);
  const [sessionExpired, setSessionExpired] = useState(false);

  const endSession = useCallback((expired = false) => {
    saveSession(null);
    setSession(null);
    setSessionExpired(expired);
  }, []);

  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(() => endSession(true), session.expiresAt - Date.now());
    return () => window.clearTimeout(timeout);
  }, [session, endSession]);

  function signIn(nextSession: Session) {
    saveSession(nextSession);
    setSession(nextSession);
    setSessionExpired(false);
  }

  return session
    ? <WalletScreen key={session.accountId} session={session} onSignOut={endSession} />
    : <AuthScreen onSignIn={signIn} sessionExpired={sessionExpired} />;
}
