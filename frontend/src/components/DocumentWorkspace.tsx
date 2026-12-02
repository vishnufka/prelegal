"use client";

import { useEffect, useMemo, useState } from "react";
import { Chat } from "./Chat";
import { DocumentPanel } from "./DocumentPanel";
import { GenericForm } from "./GenericForm";
import { GenericPreview } from "./GenericPreview";
import { NdaForm } from "./NdaForm";
import { NdaPreview } from "./NdaPreview";
import { sendChat, type ChatMessage } from "@/lib/chat";
import { fetchDocument, fetchDocuments } from "@/lib/documents/api";
import { blankTerms, emptyFields, missingFields, pdfFileName } from "@/lib/documents/fields";
import { parseTerms } from "@/lib/documents/parse";
import type { DocumentDetail, DocumentFields, DocumentSummary } from "@/lib/documents/types";
import {
  buildCoverPage,
  createDefaultFormData,
  missingFields as ndaMissingFields,
  pdfFileName as ndaPdfFileName,
  todayIso,
} from "@/lib/nda/coverPage";
import type { NdaFormData, NdaTemplate } from "@/lib/nda/types";

const NDA_ID = "mutual-nda"; // Also in backend/src/prelegal_backend/documents.py.

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I’ll help you draft a legal agreement. What do you need? Describe it in your own words, or pick a document from the menu above.",
};

const documentGreeting = (name: string): ChatMessage => ({
  role: "assistant",
  content: `Let’s put together your ${name}. To start, who are the parties?`,
});

/** The open document: the NDA with its bespoke fields, or a generic document. */
type Open =
  | { kind: "none" }
  | { kind: "nda"; fields: NdaFormData }
  | { kind: "generic"; doc: DocumentDetail; fields: DocumentFields };

async function openDocument(id: string, fields: unknown): Promise<Open> {
  if (id === NDA_ID) {
    return { kind: "nda", fields: (fields as NdaFormData | null) ?? createDefaultFormData(todayIso()) };
  }
  const doc = await fetchDocument(id);
  return { kind: "generic", doc, fields: (fields as DocumentFields | null) ?? emptyFields(doc) };
}

/** Picks a document (by menu or by chatting) and drafts it with the assistant. */
export function DocumentWorkspace({ ndaTemplate }: { ndaTemplate: NdaTemplate }) {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [open, setOpen] = useState<Open>({ kind: "none" });
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDocuments()
      .then(setDocuments)
      .catch(() => setError("Couldn’t load the list of documents. Please refresh the page."));
  }, []);

  const documentId = open.kind === "nda" ? NDA_ID : open.kind === "generic" ? open.doc.id : null;
  const hasConversation = messages.some((m) => m.role === "user");

  function confirmDiscard() {
    return !hasConversation || window.confirm("This clears the current document and conversation. Continue?");
  }

  async function choose(id: string) {
    if (!id || id === documentId || !confirmDiscard()) return;
    setError(null);
    // Block sending while the document loads, so a reply can't land on the wrong one.
    setPending(true);
    try {
      setOpen(await openDocument(id, null));
      const name = documents.find((d) => d.id === id)?.name ?? "document";
      setMessages([documentGreeting(name)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }

  function startOver() {
    if (!confirmDiscard()) return;
    setOpen({ kind: "none" });
    setMessages([GREETING]);
    setError(null);
  }

  async function send(text: string): Promise<boolean> {
    const history: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(history);
    setError(null);
    setPending(true);
    try {
      const fields = open.kind === "none" ? null : open.fields;
      const turn = await sendChat({ documentId, messages: history, fields });
      if (turn.documentId) {
        setOpen(
          turn.documentId === documentId && open.kind === "generic"
            ? { ...open, fields: turn.fields as DocumentFields }
            : await openDocument(turn.documentId, turn.fields),
        );
      }
      setMessages([...history, { role: "assistant", content: turn.reply }]);
      return true;
    } catch (e) {
      setMessages(messages);
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="document-picker" className="text-sm font-medium text-slate-800">
          Document
        </label>
        <select
          id="document-picker"
          value={documentId ?? ""}
          disabled={pending}
          onChange={(e) => choose(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
        >
          <option value="">Choose a document…</option>
          {documents.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={startOver}
          disabled={pending || (!hasConversation && open.kind === "none")}
          className="text-sm font-medium text-brand-blue hover:underline disabled:text-slate-400 disabled:no-underline"
        >
          Start over
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <section aria-label="Chat with the assistant" className="space-y-4">
          <Chat messages={messages} pending={pending} error={error} onSend={send} />
          {open.kind !== "none" && (
            <details>
              <summary className="cursor-pointer text-sm font-medium text-brand-blue hover:underline">
                Edit fields manually
              </summary>
              {/* The assistant replaces all fields when it replies, so manual edits wait until it has. */}
              <fieldset disabled={pending} className="mt-3 min-w-0 disabled:opacity-60">
                {open.kind === "nda" ? (
                  <NdaForm data={open.fields} onChange={(fields) => setOpen({ ...open, fields })} />
                ) : (
                  <GenericForm doc={open.doc} fields={open.fields} onChange={(fields) => setOpen({ ...open, fields })} />
                )}
              </fieldset>
            </details>
          )}
        </section>

        {open.kind === "nda" && <NdaPanel template={ndaTemplate} data={open.fields} />}
        {open.kind === "generic" && <GenericPanel doc={open.doc} fields={open.fields} />}
        {open.kind === "none" && (
          <section className="rounded-lg border border-dashed border-slate-300 p-8 text-sm text-slate-600">
            <h2 className="mb-2 font-semibold text-brand-navy">Your document will appear here</h2>
            <p>Tell the assistant what you need, or choose one of these from the menu:</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {documents.map((d) => (
                <li key={d.id}>{d.name}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function NdaPanel({ template, data }: { template: NdaTemplate; data: NdaFormData }) {
  const coverPage = buildCoverPage(data);
  return (
    <DocumentPanel
      missing={ndaMissingFields(data)}
      fileName={ndaPdfFileName(data)}
      renderDocument={async () => {
        const { NdaPdfDocument } = await import("./NdaPdfDocument");
        return <NdaPdfDocument coverPage={coverPage} template={template} />;
      }}
    >
      <NdaPreview coverPage={coverPage} template={template} />
    </DocumentPanel>
  );
}

function GenericPanel({ doc, fields }: { doc: DocumentDetail; fields: DocumentFields }) {
  const terms = useMemo(() => parseTerms(doc.template), [doc.template]);
  return (
    <DocumentPanel
      missing={missingFields(doc, fields)}
      blank={blankTerms(doc, fields)}
      fileName={pdfFileName(doc, fields)}
      renderDocument={async () => {
        const { GenericPdfDocument } = await import("./GenericPdfDocument");
        return <GenericPdfDocument doc={doc} terms={terms} fields={fields} />;
      }}
    >
      <GenericPreview doc={doc} terms={terms} fields={fields} />
    </DocumentPanel>
  );
}
