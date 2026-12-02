import type { NdaFormData } from "./types";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatTurn {
  reply: string;
  fields: NdaFormData;
}

const GENERIC_ERROR = "Something went wrong reaching the assistant. Please try again.";

/** Sends the conversation and current fields; returns the AI's reply and updated fields. */
export async function sendChat(
  messages: ChatMessage[],
  fields: NdaFormData,
  fetchFn: typeof fetch = fetch,
): Promise<ChatTurn> {
  let response: Response;
  try {
    response = await fetchFn("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, fields }),
    });
  } catch {
    throw new Error(GENERIC_ERROR);
  }
  if (!response.ok) {
    const detail = await response.json().then((b) => b?.detail, () => null);
    throw new Error(typeof detail === "string" ? detail : GENERIC_ERROR);
  }
  return response.json();
}
