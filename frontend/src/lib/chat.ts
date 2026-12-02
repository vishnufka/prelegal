import { apiRequest, jsonBody } from "./api";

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

const CHAT_ERROR = "Something went wrong reaching the assistant. Please try again.";

/** Sends the conversation and current fields; returns the reply, chosen document and updated fields. */
export const sendChat = (request: ChatRequest, fetchFn: typeof fetch = fetch) =>
  apiRequest<ChatTurn>("/api/chat", jsonBody("POST", request), fetchFn, CHAT_ERROR);
