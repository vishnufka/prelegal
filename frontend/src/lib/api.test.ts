import { describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest } from "./api";

const respond = (status: number, body?: unknown) =>
  vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));

describe("apiRequest", () => {
  it("returns the JSON body", async () => {
    expect(await apiRequest("/api/x", {}, respond(200, { a: 1 }))).toEqual({ a: 1 });
  });

  it("returns undefined for 204 No Content", async () => {
    expect(await apiRequest("/api/x", {}, respond(204))).toBeUndefined();
  });

  it("throws an ApiError with the status and the server's message", async () => {
    const error: ApiError = await apiRequest("/api/x", {}, respond(409, { detail: "Already exists." })).then(
      () => { throw new Error("expected a failure"); },
      (e) => e,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.message).toBe("Already exists.");
  });

  it("uses the first validation message for FastAPI 422 errors", async () => {
    const detail = [{ loc: ["body", "email"], msg: "Value error, Enter a valid email address." }];

    await expect(apiRequest("/api/x", {}, respond(422, { detail }))).rejects.toThrow(
      /^Enter a valid email address\.$/,
    );
  });

  it("falls back to a generic message, including when the network fails", async () => {
    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(apiRequest("/api/x", {}, respond(500, "oops"))).rejects.toThrow("Something went wrong");
    const error: ApiError = await apiRequest("/api/x", {}, offline).then(
      () => { throw new Error("expected a failure"); },
      (e) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
  });
});

describe("isUnauthorized", () => {
  it("is true only for 401 ApiErrors", async () => {
    const { isUnauthorized } = await import("./api");

    expect(isUnauthorized(new ApiError("Please sign in.", 401))).toBe(true);
    expect(isUnauthorized(new ApiError("Nope", 404))).toBe(false);
    expect(isUnauthorized(new Error("boom"))).toBe(false);
  });
});
