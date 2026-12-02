"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Chat } from "./Chat";
import { DocumentPanel } from "./DocumentPanel";
import { GenericForm } from "./GenericForm";
import { GenericPreview } from "./GenericPreview";
import { NdaForm } from "./NdaForm";
import { NdaPreview } from "./NdaPreview";
import { ApiError, isUnauthorized } from "@/lib/api";
import { sendChat, type ChatMessage } from "@/lib/chat";
import { DISCLAIMER } from "@/lib/disclaimer";
import { draftTitle, getDraft, queueSave, saveDraft, savesSettled, type DraftInput } from "@/lib/drafts";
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
import { useApiFailure } from "@/lib/useApiFailure";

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

/** What gets saved for the open document, or null before one is chosen. */
function snapshot(open: Open, messages: ChatMessage[], documents: DocumentSummary[]): DraftInput | null {
  if (open.kind === "none") return null;
  if (open.kind === "nda") {
    const name = documents.find((d) => d.id === NDA_ID)?.name ?? "Mutual Non-Disclosure Agreement";
    const companies = [open.fields.party1.company, open.fields.party2.company];
    return { documentId: NDA_ID, title: draftTitle(name, companies), fields: open.fields, messages };
  }
  const companies = open.doc.parties.map((role) => open.fields.parties[role]?.company ?? "");
  return { documentId: open.doc.id, title: draftTitle(open.doc.name, companies), fields: open.fields, messages };
}

const AUTOSAVE_DELAY_MS = 600;

interface SavedDraft {
  /** null until the first save creates it. */
  id: number | null;
  /** The last content saved, as JSON, to skip saves that would change nothing. */
  lastSaved: string | null;
}
type SaveStatus = "idle" | "saving" | "saved" | "error";

interface WorkspaceProps {
  ndaTemplate: NdaTemplate;
  /** A saved draft to reopen; otherwise the workspace starts a new one. */
  draftId: number | null;
  /** Called when the open draft changes: first saved (its new id), or a new one started (null). */
  onDraftChange: (id: number | null) => void;
}

/**
 * Picks a document (by menu or by chatting) and drafts it with the assistant.
 * Once a document is chosen, the draft autosaves to the user's documents.
 */
export function DocumentWorkspace({ ndaTemplate, draftId: initialDraftId, onDraftChange }: WorkspaceProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [open, setOpen] = useState<Open>({ kind: "none" });
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [pending, setPending] = useState(initialDraftId !== null);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  // The open draft's saving state. Each save captures the draft it belongs to, so a save that
  // finishes after the user has moved on still lands on the right draft and never creates it twice.
  const draft = useRef<SavedDraft>({ id: initialDraftId, lastSaved: null });
  const mounted = useRef(true);

  const fail = useApiFailure(setError);

  useEffect(() => {
    fetchDocuments()
      .then(setDocuments)
      .catch(() => setError("Couldn’t load the list of documents. Please refresh the page."));
  }, []);

  // Reopen a saved draft.
  useEffect(() => {
    if (initialDraftId === null) return;
    // Wait for any save still running from the page the user just left.
    savesSettled()
      .then(() => getDraft(initialDraftId))
      .then(async (saved) => {
        setOpen(await openDocument(saved.documentId, saved.fields));
        setMessages(saved.messages);
        const { documentId, title, fields, messages } = saved;
        draft.current.lastSaved = JSON.stringify({ documentId, title, fields, messages });
        setSaveStatus("saved");
      })
      .catch((e) => {
        // Whatever went wrong, new work here must not overwrite the draft we couldn't load.
        draft.current = { id: null, lastSaved: null };
        onDraftChange(null);
        if (e instanceof ApiError && e.status === 404) {
          setError("That document couldn’t be found. It may have been deleted. You can start a new one here.");
        } else if (isUnauthorized(e)) {
          fail(e);
        } else {
          setError("Couldn’t open that document. Go to My documents to try again, or start a new one here.");
        }
      })
      .finally(() => setPending(false));
    // Only on mount: the page remounts the workspace to open a different draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function persist(input: DraftInput) {
    const target = draft.current;
    const json = JSON.stringify(input);
    const isOpen = () => target === draft.current && mounted.current;
    queueSave(async () => {
      if (json === target.lastSaved) return;
      if (isOpen()) setSaveStatus("saving");
      try {
        const saved = await saveDraft(target.id, input);
        if (target.id === null) {
          target.id = saved.id;
          if (isOpen()) onDraftChange(saved.id);
        }
        target.lastSaved = json;
        if (isOpen()) setSaveStatus("saved");
      } catch (e) {
        if (isOpen()) setSaveStatus("error");
        if (isUnauthorized(e) && isOpen()) router.replace("/login/");
      }
    });
  }

  // Autosave shortly after anything changes: assistant replies and manual edits alike.
  const current = useMemo(() => snapshot(open, messages, documents), [open, messages, documents]);
  const latest = useRef(current);
  latest.current = current;
  useEffect(() => {
    if (!current || pending) return;
    const timer = setTimeout(() => persist(current), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, pending]);
  // Don't lose the last edit when leaving the page before the timer fires.
  useEffect(() => {
    mounted.current = true; // Set again when React's dev mode remounts.
    return () => {
      mounted.current = false;
      if (latest.current) persist(latest.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const documentId = open.kind === "nda" ? NDA_ID : open.kind === "generic" ? open.doc.id : null;
  const hasConversation = messages.some((m) => m.role === "user");

  /** Starts a fresh draft; the current one stays saved in My documents. */
  function newDraft(next: Open, greeting: ChatMessage) {
    if (latest.current) persist(latest.current);
    draft.current = { id: null, lastSaved: null };
    onDraftChange(null);
    setSaveStatus("idle");
    setOpen(next);
    setMessages([greeting]);
  }

  async function choose(id: string) {
    if (!id || id === documentId) return;
    setError(null);
    // Block sending while the document loads, so a reply can't land on the wrong one.
    setPending(true);
    try {
      const next = await openDocument(id, null);
      const name = documents.find((d) => d.id === id)?.name ?? "document";
      newDraft(next, documentGreeting(name));
    } catch (e) {
      fail(e);
    } finally {
      setPending(false);
    }
  }

  function startOver() {
    newDraft({ kind: "none" }, GREETING);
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
      fail(e);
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
          Start a new document
        </button>
        <SaveIndicator status={saveStatus} />
      </div>

      {open.kind !== "none" && (
        <p className="rounded-md border-l-4 border-brand-yellow bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">
          <span className="font-semibold text-brand-navy">Draft only. </span>
          {DISCLAIMER}
        </p>
      )}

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
          <section className="rounded-lg border border-dashed border-slate-300 bg-white/60 p-8 text-sm text-slate-600">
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

const SAVE_LABELS: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved to My documents",
  error: "Couldn’t save. Your changes will be retried with the next edit.",
};

function SaveIndicator({ status }: { status: SaveStatus }) {
  return (
    <span
      aria-live="polite"
      className={`ml-auto text-xs ${status === "error" ? "text-rose-600" : "text-slate-500"}`}
    >
      {SAVE_LABELS[status]}
    </span>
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
