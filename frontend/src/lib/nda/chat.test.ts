import { describe, expect, it, vi } from "vitest";
import { sendChat, type ChatMessage } from "./chat";
import { createDefaultFormData } from "./coverPage";

const messages: ChatMessage[] = [{ role: "user", content: "We are Acme" }];
const fields = createDefaultFormData("2026-12-01");

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe("sendChat", () => {
  it("posts the conversation and current fields to /api/chat", async () => {
    const updated = { ...fields, party1: { ...fields.party1, company: "Acme" } };
    const fetchFn = fakeFetch(200, { reply: "Who is the other party?", fields: updated });

    const result = await sendChat(messages, fields, fetchFn);

    expect(result).toEqual({ reply: "Who is the other party?", fields: updated });
    expect(fetchFn).toHaveBeenCalledWith("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, fields }),
    });
  });

  it("throws the server's message when the request fails", async () => {
    const fetchFn = fakeFetch(502, { detail: "The AI assistant is unavailable. Please try again." });

    await expect(sendChat(messages, fields, fetchFn)).rejects.toThrow(
      "The AI assistant is unavailable. Please try again.",
    );
  });

  it("throws a generic message when the error has no detail", async () => {
    const fetchFn = vi.fn(async () => new Response("Bad gateway", { status: 502 }));

    await expect(sendChat(messages, fields, fetchFn)).rejects.toThrow("Something went wrong");
  });

  it("throws a generic message when the network fails", async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(sendChat(messages, fields, fetchFn)).rejects.toThrow("Something went wrong");
  });
});
