import { ApiError, apiRequest, jsonBody } from "./api";

// The session is an HttpOnly cookie the backend sets, so the browser sends it automatically.

export interface User {
  name: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export const signUp = (details: Credentials & { name: string }, fetchFn: typeof fetch = fetch) =>
  apiRequest<User>("/api/auth/signup", jsonBody("POST", details), fetchFn);

export const signIn = (credentials: Credentials, fetchFn: typeof fetch = fetch) =>
  apiRequest<User>("/api/auth/signin", jsonBody("POST", credentials), fetchFn);

export const signOut = (fetchFn: typeof fetch = fetch) =>
  apiRequest<void>("/api/auth/signout", { method: "POST" }, fetchFn);

/** The signed-in user, or null if nobody is signed in. */
export async function fetchMe(fetchFn: typeof fetch = fetch): Promise<User | null> {
  try {
    return await apiRequest<User>("/api/auth/me", {}, fetchFn);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}
