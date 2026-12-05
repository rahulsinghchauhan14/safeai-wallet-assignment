import { ArrowDownToLine, ArrowUpRight, CircleAlert, CircleCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError, request, type Balance } from "@/lib/api";
import { formatPaise, parsePaise } from "@/lib/money";
import type { Session } from "@/lib/session";

export function WalletActions({ session, onMovement, onSessionExpired }: {
  session: Session;
  onMovement: (balance: Balance) => void;
  onSessionExpired: () => void;
}) {
  const [mode, setMode] = useState("deposit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const transferring = mode === "transfer";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const amountPaise = parsePaise(String(form.get("amount") ?? ""));
    setNotice("");
    if (amountPaise === null) {
      setError("Enter a positive whole number of paise.");
      return;
    }
    setError("");
    setBusy(true);
    const { accountId, token } = session;
    try {
      const balance = transferring
        ? (await request<{ fromAccount: Balance }>("/transfers", {
            token,
            body: { fromAccountId: accountId, toAccountId: String(form.get("recipient") ?? "").trim(), amountPaise },
          })).fromAccount
        : await request<Balance>("/accounts/" + encodeURIComponent(accountId) + "/deposits", {
            token,
            body: { amountPaise },
          });
      element.reset();
      onMovement(balance);
      setNotice(transferring ? "Sent " + formatPaise(amountPaise) + "." : "Added " + formatPaise(amountPaise) + ".");
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onSessionExpired();
      else setError(failure instanceof Error ? failure.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="gap-4 py-5 shadow-sm sm:py-6">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle><h2 className="text-lg font-semibold tracking-tight">Move money</h2></CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        <Tabs value={mode} onValueChange={value => { setMode(value); setError(""); setNotice(""); }}>
          <TabsList aria-label="Wallet actions" className="grid h-10 w-full grid-cols-2">
            <TabsTrigger value="deposit" disabled={busy}><ArrowDownToLine aria-hidden="true" /> Deposit</TabsTrigger>
            <TabsTrigger value="transfer" disabled={busy}><ArrowUpRight aria-hidden="true" /> Transfer</TabsTrigger>
          </TabsList>
          <TabsContent key={mode} value={mode} className="mt-2">
            <form onSubmit={submit} className="grid gap-3.5">
              {transferring && <div className="grid gap-2">
                <Label htmlFor="recipient">Recipient account ID</Label>
                <Input id="recipient" name="recipient" autoComplete="off" spellCheck={false} maxLength={48} placeholder="Paste the recipient’s account ID" required className="h-10 bg-card" />
              </div>}
              <div className="grid gap-2">
                <Label htmlFor="amount">Amount in paise</Label>
                <Input id="amount" name="amount" inputMode="numeric" placeholder="0" maxLength={16} required className="h-10 bg-card tabular-nums" />
              </div>
              {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
              {notice && <Alert role="status"><CircleCheck /><AlertDescription>{notice}</AlertDescription></Alert>}
              <Button type="submit" className="h-10" disabled={busy}>{busy ? "Processing…" : transferring ? "Send transfer" : "Add money"}</Button>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
