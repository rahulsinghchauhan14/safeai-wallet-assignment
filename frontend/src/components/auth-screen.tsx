import { ArrowRight, CircleAlert, CircleCheck, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { request, type Balance } from "@/lib/api";
import { readSession, type Session } from "@/lib/session";

export function AuthScreen({ onSignIn, sessionExpired }: {
  onSignIn: (session: Session) => void;
  sessionExpired: boolean;
}) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(sessionExpired ? "Your session expired. Sign in to continue." : "");
  const [error, setError] = useState("");
  const registering = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (registering) {
        await request<Balance>("/accounts", {
          body: { email, password, username: String(form.get("username") ?? "").trim() },
        });
        setMode("login");
        setNotice("Account created. Sign in to open your wallet.");
      } else {
        const { token } = await request<{ token: string }>("/login", { body: { email, password } });
        const session = readSession(token);
        if (!session) throw new Error("The wallet API did not return a valid session.");
        onSignIn(session);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(340px,0.85fr)_1.15fr]">
      <div className="wallet-surface relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col xl:p-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-48 -bottom-64 size-[43rem] rounded-full border border-white/10">
          <div className="absolute inset-14 rounded-full border border-white/10" />
          <div className="absolute inset-28 rounded-full border border-white/10" />
        </div>
        <div className="relative flex items-center gap-3 text-lg font-semibold">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15"><Wallet className="size-5" /></span> Wallet
        </div>
        <div className="relative my-auto py-16">
          <p className="max-w-[11ch] text-5xl leading-tight font-semibold tracking-tight xl:text-6xl">Manage your wallet</p>
          <p className="mt-5 max-w-xs text-base leading-relaxed text-violet-100">Add money, send transfers, and find any transaction in your wallet.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-4 sm:p-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center gap-3 text-lg font-semibold lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Wallet className="size-5" /></span> Wallet
          </div>
          <Card className="gap-6 border bg-card py-7 shadow-sm sm:py-9">
            <CardHeader className="gap-2 px-5 sm:px-8">
              <CardTitle><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{registering ? "Create your account" : "Sign in to Wallet"}</h1></CardTitle>
              <CardDescription>{registering ? "Set up your wallet with a username and email." : "Enter your email and password to continue."}</CardDescription>
            </CardHeader>
            <CardContent className="px-5 sm:px-8">
              <Tabs value={mode} onValueChange={value => { setMode(value); setError(""); setNotice(""); }}>
                <TabsList aria-label="Wallet access" className="grid h-11 w-full grid-cols-2">
                  <TabsTrigger value="login" disabled={busy}>Sign in</TabsTrigger>
                  <TabsTrigger value="register" disabled={busy}>Create account</TabsTrigger>
                </TabsList>
                <TabsContent key={mode} value={mode} className="mt-4">
                  <form onSubmit={submit} className="grid gap-4">
                    {registering && <div className="grid gap-2">
                      <Label htmlFor="username">Username</Label>
                      <Input id="username" name="username" autoComplete="username" maxLength={64} required className="h-11 bg-card" />
                    </div>}
                    <div className="grid gap-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" name="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required className="h-11 bg-card" />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="password">Password</Label>
                      <Input id="password" type="password" name="password" autoComplete={registering ? "new-password" : "current-password"} minLength={8} maxLength={128} required className="h-11 bg-card" />
                      {registering && <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>}
                    </div>
                    {notice && <Alert role="status"><CircleCheck /><AlertDescription>{notice}</AlertDescription></Alert>}
                    {error && <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
                    <Button type="submit" size="lg" className="h-11 justify-between" disabled={busy}>
                      {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
