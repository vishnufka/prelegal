"use client";

import { useEffect, useState } from "react";
import { DownloadButton } from "./DownloadButton";
import { NdaChat } from "./NdaChat";
import { NdaForm } from "./NdaForm";
import { NdaPreview } from "./NdaPreview";
import {
  buildCoverPage,
  createDefaultFormData,
  missingFields,
  pdfFileName,
  todayIso,
} from "@/lib/nda/coverPage";
import type { NdaTemplate } from "@/lib/nda/types";

export function NdaCreator({ template }: { template: NdaTemplate }) {
  const [data, setData] = useState(createDefaultFormData);
  // The assistant replaces all fields when it replies, so manual edits wait until it has.
  const [chatPending, setChatPending] = useState(false);

  // Default the effective date to today in the user's time zone. Done after
  // mount so the statically rendered page doesn't bake in the build date.
  useEffect(() => {
    setData((d) => (d.effectiveDate ? d : { ...d, effectiveDate: todayIso() }));
  }, []);

  const coverPage = buildCoverPage(data);
  const missing = missingFields(data);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <section aria-label="NDA details" className="space-y-4">
        <NdaChat data={data} onChange={setData} onPendingChange={setChatPending} />
        <details>
          <summary className="cursor-pointer text-sm font-medium text-brand-blue hover:underline">
            Edit fields manually
          </summary>
          <fieldset disabled={chatPending} className="mt-3 min-w-0 disabled:opacity-60">
            <NdaForm data={data} onChange={setData} />
          </fieldset>
        </details>
      </section>

      <section aria-label="NDA preview" className="lg:sticky lg:top-6">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Preview</h2>
            <p id="nda-missing" aria-live="polite" className="mt-1 text-xs text-slate-600">
              {missing.length > 0
                ? `Still needed before download: ${missing.join(", ")}`
                : "Ready to download."}
            </p>
          </div>
          <DownloadButton
            coverPage={coverPage}
            template={template}
            fileName={pdfFileName(data)}
            disabled={missing.length > 0}
            describedBy="nda-missing"
          />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <NdaPreview coverPage={coverPage} template={template} />
        </div>
      </section>
    </div>
  );
}
