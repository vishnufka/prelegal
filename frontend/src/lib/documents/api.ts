import type { DocumentDetail, DocumentSummary } from "./types";

async function getJson<T>(url: string, fetchFn: typeof fetch): Promise<T> {
  const response = await fetchFn(url);
  if (!response.ok) throw new Error(`Couldn’t load ${url} (${response.status})`);
  return response.json();
}

export const fetchDocuments = (fetchFn: typeof fetch = fetch) =>
  getJson<DocumentSummary[]>("/api/documents", fetchFn);

export const fetchDocument = (id: string, fetchFn: typeof fetch = fetch) =>
  getJson<DocumentDetail>(`/api/documents/${encodeURIComponent(id)}`, fetchFn);
