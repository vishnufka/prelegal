export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Fields are the NDA's NdaFormData or a generic document's DocumentFields, depending on
// documentId, so they're typed loosely here and narrowed by the caller.
export interface ChatRequest {
  /** null until the assistant (or the document menu) has chosen a document. */
  documentId: string | null;
  messages: ChatMessage[];
  fields: unknown;
}

export interface ChatTurn {
  reply: string;
  documentId: string | null;
  fields: unknown;
}

const GENERIC_ERROR = "Something went wrong reaching the assistant. Please try again.";

/** Sends the conversation and current fields; returns the reply, chosen document and updated fields. */
export async function sendChat(request: ChatRequest, fetchFn: typeof fetch = fetch): Promise<ChatTurn> {
  let response: Response;
  try {
    response = await fetchFn("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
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
