import { describe, expect, it, vi } from "vitest";
import { fetchMe, signIn, signOut, signUp } from "./auth";

const user = { name: "Jane Doe", email: "jane@example.com" };
const respond = (status: number, body?: unknown) =>
  vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));

describe("auth", () => {
  it("signs up with name, email and password", async () => {
    const fetchFn = respond(201, user);

    expect(await signUp({ name: "Jane Doe", email: "jane@example.com", password: "pw12345678" }, fetchFn)).toEqual(user);
    expect(fetchFn).toHaveBeenCalledWith("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Jane Doe", email: "jane@example.com", password: "pw12345678" }),
    });
  });

  it("signs in and surfaces a wrong password as the server's message", async () => {
    expect(await signIn({ email: "jane@example.com", password: "x" }, respond(200, user))).toEqual(user);
    await expect(
      signIn({ email: "jane@example.com", password: "x" }, respond(401, { detail: "No match." })),
    ).rejects.toThrow("No match.");
  });

  it("returns the signed-in user, or null when signed out", async () => {
    expect(await fetchMe(respond(200, user))).toEqual(user);
    expect(await fetchMe(respond(401, { detail: "Please sign in." }))).toBeNull();
  });

  it("still throws for other failures when checking the session", async () => {
    await expect(fetchMe(respond(500))).rejects.toThrow();
  });

  it("signs out", async () => {
    const fetchFn = respond(204);

    await signOut(fetchFn);

    expect(fetchFn).toHaveBeenCalledWith("/api/auth/signout", { method: "POST" });
  });
});
