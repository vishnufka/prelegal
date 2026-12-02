"use client";

import { useEffect, useState } from "react";
import { fetchDocuments } from "@/lib/documents/api";
import type { DocumentSummary } from "@/lib/documents/types";

/** The agreements Prelegal can draft, from the backend's catalog. */
export function Catalog() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);

  useEffect(() => {
    fetchDocuments().then(setDocuments).catch(() => setDocuments([]));
  }, []);

  return (
    <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((d) => (
        <li key={d.id} className="border-l-2 border-brand-yellow pl-4">
          <h3 className="font-semibold text-brand-navy">{d.name}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{d.description.replace(/^Common Paper /, "")}</p>
        </li>
      ))}
    </ul>
  );
}
