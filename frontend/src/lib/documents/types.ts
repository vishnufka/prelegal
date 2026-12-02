import type { Party, Segment } from "@/lib/nda/types";

export interface DocumentSummary {
  id: string;
  name: string;
  description: string;
}

/** A document's details from the backend; the NDA's lists are empty (it has bespoke fields). */
export interface DocumentDetail extends DocumentSummary {
  parties: string[];
  terms: string[];
  /** The standard terms as template markdown. */
  template: string;
}

/** Fill-ins of a generic (non-NDA) document, keyed by party role and term name. */
export interface DocumentFields {
  parties: Record<string, Party>;
  terms: Record<string, string>;
}

/** A numbered clause of the standard terms, with nested sub-clauses. */
export interface Clause {
  /** As shown in the document, e.g. "1.", "1.2." or "(a)". */
  label: string;
  heading?: string;
  body: Segment[];
  children: Clause[];
}

export interface ParsedTerms {
  title: string;
  clauses: Clause[];
}
