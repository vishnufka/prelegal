import { apiRequest, jsonBody } from "./api";
import type { ChatMessage } from "./chat";

/** What the workspace saves: the chosen document, its fields and the conversation. */
export interface DraftInput {
  documentId: string;
  title: string;
  fields: unknown;
  messages: ChatMessage[];
}

export interface DraftSummary {
  id: number;
  documentId: string;
  documentName: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export type Draft = DraftSummary & DraftInput;

export const listDrafts = (fetchFn: typeof fetch = fetch) => apiRequest<DraftSummary[]>("/api/drafts", {}, fetchFn);

export const getDraft = (id: number, fetchFn: typeof fetch = fetch) =>
  apiRequest<Draft>(`/api/drafts/${id}`, {}, fetchFn);

/** Creates the draft if it has no id yet, otherwise replaces it. */
export const saveDraft = (id: number | null, draft: DraftInput, fetchFn: typeof fetch = fetch) =>
  id === null
    ? apiRequest<Draft>("/api/drafts", jsonBody("POST", draft), fetchFn)
    : apiRequest<Draft>(`/api/drafts/${id}`, jsonBody("PUT", draft), fetchFn);

export const deleteDraft = (id: number, fetchFn: typeof fetch = fetch) =>
  apiRequest<void>(`/api/drafts/${id}`, { method: "DELETE" }, fetchFn);

/** E.g. "Pilot Agreement: Brightloop & Northwind", naming whichever companies are known. */
export function draftTitle(documentName: string, companies: string[]): string {
  const known = companies.map((c) => c.trim()).filter(Boolean);
  return known.length ? `${documentName}: ${known.join(" & ")}` : documentName;
}

// Saves run one at a time, app-wide, so they land in order. Pages that read drafts (the list)
// or end the session (sign-out) wait for pending saves first, so a just-made edit isn't missed.
let pendingSaves: Promise<void> = Promise.resolve();

/** Queues a save; failures are the task's own to handle and never stop later saves. */
export function queueSave(task: () => Promise<void>): void {
  pendingSaves = pendingSaves.then(task).catch(() => {});
}

/** Resolves once every save queued so far has finished. */
export const savesSettled = () => pendingSaves;
