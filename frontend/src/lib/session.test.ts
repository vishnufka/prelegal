import { beforeEach, describe, expect, it } from "vitest";
import { displayNameFromEmail, getUser, signIn, signOut, type KeyValueStore } from "./session";

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("displayNameFromEmail", () => {
  it("turns the local part into a capitalised name", () => {
    expect(displayNameFromEmail("jane.doe@example.com")).toBe("Jane Doe");
    expect(displayNameFromEmail("bob_smith-jones@x.io")).toBe("Bob Smith Jones");
  });

  it("falls back to the whole input when there is no @", () => {
    expect(displayNameFromEmail("alice")).toBe("Alice");
  });

  it("returns a generic name for blank input", () => {
    expect(displayNameFromEmail("   ")).toBe("Guest");
  });
});

describe("session", () => {
  let store: KeyValueStore;
  beforeEach(() => {
    store = memoryStore();
  });

  it("has no user until signed in", () => {
    expect(getUser(store)).toBeNull();
  });

  it("signs in with any email and remembers the user", () => {
    const user = signIn(store, " Jane.Doe@Example.com ");
    expect(user).toEqual({ email: "jane.doe@example.com", name: "Jane Doe" });
    expect(getUser(store)).toEqual(user);
  });

  it("signs out", () => {
    signIn(store, "a@b.c");
    signOut(store);
    expect(getUser(store)).toBeNull();
  });

  it("ignores corrupt stored data", () => {
    store.setItem("prelegal.user", "{not json");
    expect(getUser(store)).toBeNull();
    store.setItem("prelegal.user", JSON.stringify({ email: 1 }));
    expect(getUser(store)).toBeNull();
  });
});
