/** Failures before anything was sent, so trying again can't save twice. */
const NOT_CONNECTED = new Set([
  "EAI_AGAIN",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
]);

const RETRY_DELAYS_MS = [500, 1000, 2000];

/** `fetch` hides the network error in `cause`. */
function networkErrorCode(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined;
  return cause instanceof Error && "code" in cause
    ? String(cause.code)
    : "unknown";
}

/** `fetch` that rides out short connection dropouts. */
export async function fetchWithRetry(
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(input, init);
    } catch (error) {
      const code = networkErrorCode(error);
      const delay = RETRY_DELAYS_MS[attempt];
      const retry = delay !== undefined && NOT_CONNECTED.has(code);
      console.warn(
        `Database connection failed (${code}).${retry ? " Trying again." : ""}`,
      );
      if (!retry) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
