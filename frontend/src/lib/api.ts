export interface Balance {
  accountId: string;
  balancePaise: number;
}

export interface Transaction {
  id: string;
  fromAccountId: string | null;
  toAccountId: string;
  amountPaise: number;
  createdAt: string;
}

export interface TransactionPage {
  transactions: Transaction[];
  hasMore: boolean;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function request<T>(path: string, options: {
  token?: string;
  body?: object;
  signal?: AbortSignal;
} = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      method: options.body ? "POST" : "GET",
      headers: {
        ...(options.token && { Authorization: "Bearer " + options.token }),
        ...(options.body && { "Content-Type": "application/json" }),
      },
      body: options.body && JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, "Could not reach the wallet API. Try again.");
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new ApiError(response.status, body?.error?.message ?? "The wallet API could not complete this request.");
  }
  return body as T;
}
