import { describe, expect, it, vi } from "vitest";
import { fetchDocument, fetchDocuments } from "./api";

const ok = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body)));

describe("documents api", () => {
  it("lists documents", async () => {
    const fetchFn = ok([{ id: "sla", name: "Service Level Agreement", description: "d" }]);

    expect(await fetchDocuments(fetchFn)).toHaveLength(1);
    expect(fetchFn).toHaveBeenCalledWith("/api/documents");
  });

  it("loads one document by id", async () => {
    const fetchFn = ok({ id: "sla" });

    await fetchDocument("sla", fetchFn);

    expect(fetchFn).toHaveBeenCalledWith("/api/documents/sla");
  });

  it("throws when the request fails", async () => {
    const fetchFn = vi.fn(async () => new Response("no", { status: 404 }));

    await expect(fetchDocument("nope", fetchFn)).rejects.toThrow("404");
  });
});
