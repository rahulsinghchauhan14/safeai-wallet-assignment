import { Check, CircleAlert, Copy, LogOut, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { TransactionHistory, type HistorySearch } from "@/components/transaction-history";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletActions } from "@/components/wallet-actions";
import { ApiError, request, type Balance, type TransactionPage } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import type { Session } from "@/lib/session";

export function WalletScreen({ session, onSignOut }: {
  session: Session;
  onSignOut: (expired?: boolean) => void;
}) {
  const [balance, setBalance] = useState<Balance | null>(null);
  const [balanceError, setBalanceError] = useState("");
  const [search, setSearch] = useState<HistorySearch>({ query: "", page: 1 });
  const [history, setHistory] = useState<TransactionPage | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [revision, setRevision] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const accountPath = "/accounts/" + encodeURIComponent(session.accountId);
  const sessionExpired = useCallback(() => onSignOut(true), [onSignOut]);

  useEffect(() => {
    const controller = new AbortController();
    setBalanceError("");
    request<Balance>(accountPath + "/balance", { token: session.token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setBalance(value); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) sessionExpired();
        else setBalanceError(error.message);
      });
    return () => controller.abort();
  }, [accountPath, revision, session.token, sessionExpired]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: search.query, page: String(search.page) });
    setHistory(null);
    setHistoryError("");
    request<TransactionPage>(accountPath + "/transactions?" + params, { token: session.token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setHistory(value); })
      .catch(error => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) sessionExpired();
        else setHistoryError(error.message);
      });
    return () => controller.abort();
  }, [accountPath, revision, search, session.token, sessionExpired]);

  function retry() {
    setRevision(value => value + 1);
  }

  function updateWallet(nextBalance: Balance) {
    setBalance(nextBalance);
    setSearch(value => ({ ...value, page: 1 }));
    retry();
  }

  async function copyAccountId() {
    try {
      await navigator.clipboard.writeText(session.accountId);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the account ID to copy it.");
    }
  }

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-7">
          <div className="flex items-center gap-2.5 text-base font-semibold">
            <span className="grid size-9 place-items-center rounded-[10px] bg-primary text-primary-foreground">
              <Wallet aria-hidden="true" className="size-[18px]" />
            </span>
            Wallet
          </div>
          <Button variant="outline" size="sm" className="h-9 bg-card" onClick={() => onSignOut()}><LogOut aria-hidden="true" /> Sign out</Button>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-5 px-4 pt-7 pb-12 sm:gap-6 sm:px-7 sm:pt-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Wallet overview</h1>
        <div className="grid min-w-0 items-stretch gap-5 lg:grid-cols-[1.4fr_1fr] lg:gap-6">
          <Card className="wallet-surface relative min-w-0 overflow-hidden border-0 py-0 text-white shadow-sm">
            <div aria-hidden="true" className="pointer-events-none absolute -top-28 -right-32 size-96 rounded-full border border-white/15">
              <div className="absolute inset-10 rounded-full border border-white/15" />
              <div className="absolute inset-20 rounded-full border border-white/15" />
            </div>
            <CardContent className="relative flex h-full min-h-56 flex-col justify-between gap-6 p-5 sm:p-7">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-medium text-violet-100"><Wallet aria-hidden="true" className="size-4" /> Available balance</h2>
                {balance ? <p className="mt-3 text-[clamp(1.5rem,5vw,3rem)] leading-tight font-semibold tracking-tight break-all tabular-nums">{formatPaise(balance.balancePaise)}</p>
                  : balanceError ? <p className="mt-3 text-xl font-semibold">Balance unavailable</p>
                  : <Skeleton role="status" aria-label="Loading balance" className="mt-4 h-10 w-40 bg-white/20" />}
              </div>
              <div>
                <Separator className="mb-4 bg-white/20" />
                <div className="flex min-w-0 flex-wrap items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-violet-100">Account ID</p>
                    <p className="mt-1 font-mono text-xs break-all sm:text-sm">{session.accountId}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={copyAccountId} className="bg-white/10 text-white hover:bg-white/20 hover:text-white">
                    {copyStatus === "Copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    {copyStatus === "Copied" ? "Copied" : "Copy ID"}
                  </Button>
                  <span className="sr-only" role="status">{copyStatus}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <WalletActions session={session} onMovement={updateWallet} onSessionExpired={sessionExpired} />
        </div>
        {balanceError && <div className="flex flex-wrap items-start gap-2">
          <Alert variant="destructive" className="w-auto flex-1"><CircleAlert /><AlertDescription>{balanceError}</AlertDescription></Alert>
          <Button variant="outline" onClick={retry}>Retry balance</Button>
        </div>}
        <TransactionHistory accountId={session.accountId} search={search} result={history} error={historyError} onSearch={setSearch} onRetry={retry} />
      </main>
    </>
  );
}
