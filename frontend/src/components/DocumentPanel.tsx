"use client";

import { DownloadButton } from "./DownloadButton";

interface DocumentPanelProps {
  /** Required fields still missing; download is disabled until there are none. */
  missing: string[];
  /** Optional fields still blank, shown for information. */
  blank?: string[];
  fileName: string;
  renderDocument: () => Promise<React.ReactElement>;
  children: React.ReactNode;
}

/** The preview column: what's still needed, the download button, and the document preview. */
export function DocumentPanel({ missing, blank = [], fileName, renderDocument, children }: DocumentPanelProps) {
  return (
    <section aria-label="Document preview" className="lg:sticky lg:top-6">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Preview</h2>
          <p id="doc-missing" aria-live="polite" className="mt-1 text-xs text-slate-600">
            {missing.length > 0 ? `Still needed before download: ${missing.join(", ")}` : "Ready to download."}
            {blank.length > 0 && ` Not filled in yet (optional): ${blank.join(", ")}.`}
          </p>
        </div>
        <DownloadButton
          renderDocument={renderDocument}
          fileName={fileName}
          disabled={missing.length > 0}
          describedBy="doc-missing"
        />
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        {children}
      </div>
    </section>
  );
}
