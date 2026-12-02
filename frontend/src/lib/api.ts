const GENERIC_ERROR = "Something went wrong. Please try again.";

/** A failed API call. `status` is the HTTP status, or 0 if the server couldn't be reached. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** FastAPI errors carry `detail`: a message, or a list of validation errors for 422s. */
function errorMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  const first = Array.isArray(detail) ? detail[0]?.msg : undefined;
  return typeof first === "string" ? first.replace(/^Value error, /, "") : fallback;
}

/** Calls the backend and returns its JSON (undefined for 204); throws ApiError on failure. */
export async function apiRequest<T>(
  url: string,
  init: RequestInit = {},
  fetchFn: typeof fetch = fetch,
  fallback = GENERIC_ERROR,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchFn(url, init);
  } catch {
    throw new ApiError(fallback, 0);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(errorMessage(body, fallback), response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

/** RequestInit for sending `body` as JSON. */
export const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** True if the call failed because nobody is signed in (or the session expired). */
export const isUnauthorized = (e: unknown) => e instanceof ApiError && e.status === 401;
