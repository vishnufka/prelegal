import { describe, expect, it, vi } from "vitest";
import { deleteDraft, draftTitle, getDraft, listDrafts, saveDraft, type DraftInput } from "./drafts";

const input: DraftInput = {
  documentId: "pilot-agreement",
  title: "Pilot Agreement",
  fields: { parties: {}, terms: {} },
  messages: [{ role: "user", content: "hi" }],
};
const saved = { ...input, id: 7, documentName: "Pilot Agreement", createdAt: "t", updatedAt: "t" };
const respond = (status: number, body?: unknown) =>
  vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));
const jsonInit = (method: string) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(input),
});

describe("drafts api", () => {
  it("creates a new draft when it has no id yet", async () => {
    const fetchFn = respond(201, saved);

    expect(await saveDraft(null, input, fetchFn)).toEqual(saved);
    expect(fetchFn).toHaveBeenCalledWith("/api/drafts", jsonInit("POST"));
  });

  it("updates an existing draft", async () => {
    const fetchFn = respond(200, saved);

    await saveDraft(7, input, fetchFn);

    expect(fetchFn).toHaveBeenCalledWith("/api/drafts/7", jsonInit("PUT"));
  });

  it("lists, loads and deletes drafts", async () => {
    const list = respond(200, [saved]);
    const one = respond(200, saved);
    const remove = respond(204);

    expect(await listDrafts(list)).toEqual([saved]);
    expect(await getDraft(7, one)).toEqual(saved);
    await deleteDraft(7, remove);

    expect(list).toHaveBeenCalledWith("/api/drafts", {});
    expect(one).toHaveBeenCalledWith("/api/drafts/7", {});
    expect(remove).toHaveBeenCalledWith("/api/drafts/7", { method: "DELETE" });
  });
});

describe("draftTitle", () => {
  it("names the document and the companies filled in so far", () => {
    expect(draftTitle("Pilot Agreement", ["Brightloop", " Northwind "])).toBe(
      "Pilot Agreement: Brightloop & Northwind",
    );
    expect(draftTitle("Pilot Agreement", ["", "Northwind"])).toBe("Pilot Agreement: Northwind");
    expect(draftTitle("Pilot Agreement", ["", " "])).toBe("Pilot Agreement");
  });
});

describe("save queue", () => {
  it("runs saves one at a time, in order, and lets others wait for them", async () => {
    const { queueSave, savesSettled } = await import("./drafts");
    const order: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));

    queueSave(async () => {
      await gate;
      order.push("first");
    });
    queueSave(async () => {
      order.push("second");
    });
    const settled = savesSettled().then(() => order.push("settled"));

    await Promise.resolve();
    expect(order).toEqual([]);
    release();
    await settled;
    expect(order).toEqual(["first", "second", "settled"]);
  });

  it("keeps going after a failed save", async () => {
    const { queueSave, savesSettled } = await import("./drafts");
    let ran = false;

    queueSave(async () => {
      throw new Error("offline");
    });
    queueSave(async () => {
      ran = true;
    });
    await savesSettled();

    expect(ran).toBe(true);
  });
});
