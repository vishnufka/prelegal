"use client";

import { useState } from "react";

interface DownloadButtonProps {
  /** Builds the PDF document element; called on click so the PDF code loads lazily. */
  renderDocument: () => Promise<React.ReactElement>;
  fileName: string;
  disabled: boolean;
  /** Id of the element explaining why the button may be disabled. */
  describedBy?: string;
}

export function DownloadButton({ renderDocument, fileName, disabled, describedBy }: DownloadButtonProps) {
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");

  async function download() {
    setStatus("working");
    try {
      // Load the PDF renderer only when needed; it is large.
      const [{ pdf }, element] = await Promise.all([import("@react-pdf/renderer"), renderDocument()]);
      // react-pdf's types expect a <Document> element; renderDocument returns one.
      const blob = await pdf(element as Parameters<typeof pdf>[0]).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Revoke after the browser has started the download.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("idle");
    } catch (error) {
      console.error("PDF generation failed", error);
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={download}
        disabled={disabled || status === "working"}
        aria-describedby={describedBy}
        className="rounded-md bg-brand-purple px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-purple/90 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {status === "working" ? "Preparing PDF…" : "Download PDF"}
      </button>
      {status === "error" && (
        <span role="alert" className="text-xs text-rose-600">
          Couldn’t create the PDF. Please try again.
        </span>
      )}
    </div>
  );
}
