// Fake sign-in for the v1 foundation: there is no authentication yet. Any email
// is accepted and the "session" is just the user remembered in browser storage.

export interface User {
  email: string;
  name: string;
}

/** The subset of the Web Storage API we use, so tests can pass an in-memory store. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "prelegal.user";

export function displayNameFromEmail(email: string): string {
  const local = email.trim().split("@")[0];
  const name = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
  return name || "Guest";
}

export function getUser(store: KeyValueStore): User | null {
  try {
    const user = JSON.parse(store.getItem(KEY) ?? "null");
    return typeof user?.email === "string" && typeof user?.name === "string" ? user : null;
  } catch {
    return null;
  }
}

export function signIn(store: KeyValueStore, email: string): User {
  const normalised = email.trim().toLowerCase();
  const user = { email: normalised, name: displayNameFromEmail(normalised) };
  store.setItem(KEY, JSON.stringify(user));
  return user;
}

export function signOut(store: KeyValueStore): void {
  store.removeItem(KEY);
}
