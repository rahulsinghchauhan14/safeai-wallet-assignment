import {
  ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, CircleAlert, History, Plus, Search, X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TransactionPage } from "@/lib/api";
import { formatPaise } from "@/lib/money";

export interface HistorySearch {
  query: string;
  page: number;
}

const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function TransactionHistory({ accountId, search, result, error, onSearch, onRetry }: {
  accountId: string;
  search: HistorySearch;
  result: TransactionPage | null;
  error: string;
  onSearch: (value: HistorySearch) => void;
  onRetry: () => void;
}) {
  const [draft, setDraft] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch({ query: draft.trim(), page: 1 });
  }

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-sm">
      <CardHeader className="gap-4 px-4 pt-5 pb-5 sm:px-6 lg:flex lg:items-center lg:justify-between">
        <div>
          <CardTitle><h2 className="text-lg font-semibold tracking-tight">Transaction history</h2></CardTitle>
          <CardDescription className="mt-1">Search by transaction ID, account ID, or type.</CardDescription>
        </div>
        <form role="search" onSubmit={submit} className="flex min-w-0 flex-wrap items-center gap-2 min-[360px]:flex-nowrap">
          <div className="relative min-w-32 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label="Search transactions" placeholder="Search history" value={draft} onChange={event => setDraft(event.target.value)} maxLength={80} className="h-10 w-full bg-card pl-9 lg:w-64" />
          </div>
          {search.query && <Button type="button" size="icon" variant="ghost" aria-label="Clear search" onClick={() => { setDraft(""); onSearch({ query: "", page: 1 }); }}><X /></Button>}
          <Button type="submit" variant="outline" className="h-10 bg-card">Search</Button>
        </form>
      </CardHeader>
      <CardContent className="p-0" aria-busy={!result && !error}>
        {error ? <div className="px-4 pb-5 sm:px-6">
          <Alert variant="destructive"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>
          <Button variant="outline" className="mt-3" onClick={onRetry}>Try again</Button>
        </div> : !result ? <div className="grid gap-3 px-4 pb-6 sm:px-6" role="status" aria-label="Loading transactions">
          <Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" />
        </div> : result.transactions.length === 0 ? <div className="flex flex-col items-center gap-2 border-t px-4 py-12 text-center">
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-accent text-primary"><History className="size-5" /></span>
          <p className="font-medium">{search.query ? "No matching transactions" : "No transactions yet"}</p>
          <p className="text-sm text-muted-foreground">{search.query ? "Try a different ID or type." : "Deposits and transfers will appear here."}</p>
        </div> : <Table className="max-sm:table-fixed">
          <TableHeader className="border-y bg-muted/65">
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4 sm:pl-6">Transaction</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="hidden lg:table-cell">Other account</TableHead>
              <TableHead className="pr-4 text-right max-sm:w-[38%] sm:pr-6">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.transactions.map(transaction => {
              const sent = transaction.fromAccountId === accountId;
              const kind = transaction.fromAccountId === null ? "Deposit" : sent ? "Sent" : "Received";
              const Icon = transaction.fromAccountId === null ? Plus : sent ? ArrowUpRight : ArrowDownLeft;
              const other = sent ? transaction.toAccountId : transaction.fromAccountId;
              const date = dateTime.format(new Date(transaction.createdAt));
              return <TableRow key={transaction.id}>
                <TableCell className="py-3 pl-4 sm:pl-6">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary" aria-hidden="true"><Icon className="size-4" /></span>
                    <div className="min-w-0">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="xs" className="h-auto px-0 py-0.5" aria-label={"View " + kind.toLowerCase() + " transaction"}>
                            <Badge variant="outline" className="px-1.5 font-medium">{kind}</Badge>
                            <ChevronRight aria-hidden="true" className="size-3 text-muted-foreground" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Transaction details</DialogTitle>
                            <DialogDescription>{kind} · {date}</DialogDescription>
                          </DialogHeader>
                          <dl className="grid gap-4 text-sm">
                            <div><dt className="font-medium">Amount</dt><dd className="mt-1 tabular-nums">{sent ? "−" : "+"}{formatPaise(transaction.amountPaise)}</dd></div>
                            <div><dt className="font-medium">Transaction ID</dt><dd className="mt-1 font-mono break-all text-muted-foreground">{transaction.id}</dd></div>
                            {transaction.fromAccountId && <div><dt className="font-medium">From account</dt><dd className="mt-1 font-mono break-all text-muted-foreground">{transaction.fromAccountId}</dd></div>}
                            <div><dt className="font-medium">To account</dt><dd className="mt-1 font-mono break-all text-muted-foreground">{transaction.toAccountId}</dd></div>
                          </dl>
                        </DialogContent>
                      </Dialog>
                      <span className="ml-2 hidden font-mono text-xs text-muted-foreground sm:inline" title={transaction.id}>{transaction.id.slice(0, 8)}</span>
                      <div className="mt-0.5 text-xs whitespace-normal text-muted-foreground md:hidden">{date}</div>
                      {other && <div className="mt-1 text-xs text-muted-foreground lg:hidden">
                        <span>Other account</span>
                        <code className="block max-w-48 font-mono break-all whitespace-normal">{other}</code>
                      </div>}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">{date}</TableCell>
                <TableCell className="hidden font-mono text-xs break-all whitespace-normal text-muted-foreground lg:table-cell">{other ?? "—"}</TableCell>
                <TableCell className={"pr-4 text-right font-semibold tabular-nums max-sm:break-words max-sm:whitespace-normal sm:pr-6" + (sent ? "" : " text-emerald-700")}>
                  {sent ? "−" : "+"}{formatPaise(transaction.amountPaise)}
                </TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table>}
        {result && (result.hasMore || search.page > 1) && <div className="flex items-center justify-between gap-2 border-t px-4 py-3 sm:px-6">
          <span className="text-sm text-muted-foreground">Page {search.page}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" aria-label="Previous page" disabled={search.page === 1} onClick={() => onSearch({ ...search, page: search.page - 1 })}><ChevronLeft /></Button>
            <Button variant="outline" size="icon" aria-label="Next page" disabled={!result.hasMore} onClick={() => onSearch({ ...search, page: search.page + 1 })}><ChevronRight /></Button>
          </div>
        </div>}
      </CardContent>
    </Card>
  );
}
