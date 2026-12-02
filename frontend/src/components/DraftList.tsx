"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteDraft, listDrafts, savesSettled, type DraftSummary } from "@/lib/drafts";
import { useApiFailure } from "@/lib/useApiFailure";
import { primaryButton } from "./styles";

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** The signed-in user's saved documents, most recently edited first. */
export function DraftList() {
  const [drafts, setDrafts] = useState<DraftSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fail = useApiFailure(setError);

  useEffect(() => {
    // A draft edited just before coming here may still be saving.
    savesSettled().then(() => listDrafts()).then(setDrafts).catch(fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function remove(draft: DraftSummary) {
    if (!window.confirm(`Delete “${draft.title}”? This can’t be undone.`)) return;
    setError(null);
    try {
      await deleteDraft(draft.id);
      setDrafts((all) => all?.filter((d) => d.id !== draft.id) ?? null);
    } catch (e) {
      fail(e);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-brand-navy">My documents</h1>
          <p className="mt-2 text-slate-600">Every agreement you’ve started, saved as you worked on it.</p>
        </div>
        <Link
          href="/app/"
          className={primaryButton}
        >
          New document
        </Link>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      {drafts === null && !error && <p className="text-sm text-slate-500">Loading your documents…</p>}

      {drafts?.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 p-10 text-center">
          <h2 className="font-semibold text-brand-navy">No documents yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Start one by telling the assistant what you need. It’s saved here automatically.
          </p>
          <Link href="/app/" className="mt-4 inline-block text-sm font-medium text-brand-blue hover:underline">
            Draft your first document
          </Link>
        </div>
      )}

      {drafts && drafts.length > 0 && (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {drafts.map((draft) => (
            <li key={draft.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/app/?draft=${draft.id}`}
                  className="font-medium text-brand-navy hover:text-brand-blue hover:underline"
                >
                  {draft.title}
                </Link>
                <p className="text-sm text-slate-500">{draft.documentName}</p>
              </div>
              <p className="text-sm text-slate-500">
                Edited <time dateTime={draft.updatedAt}>{formatter.format(new Date(draft.updatedAt))}</time>
              </p>
              <button
                type="button"
                onClick={() => remove(draft)}
                aria-label={`Delete ${draft.title}`}
                className="text-sm font-medium text-slate-500 hover:text-rose-600"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
