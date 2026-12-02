import type { DocumentDetail, DocumentFields } from "./types";

export function emptyFields(doc: DocumentDetail): DocumentFields {
  return {
    parties: Object.fromEntries(
      doc.parties.map((role) => [role, { name: "", title: "", company: "", noticeAddress: "" }]),
    ),
    terms: Object.fromEntries(doc.terms.map((term) => [term, ""])),
  };
}

/** What must be filled before download: each party's company. */
export function missingFields(doc: DocumentDetail, fields: DocumentFields): string[] {
  return doc.parties
    .filter((role) => !fields.parties[role]?.company.trim())
    .map((role) => `${role} company`);
}

/** Terms still blank; many are optional, so these don't block download. */
export function blankTerms(doc: DocumentDetail, fields: DocumentFields): string[] {
  return doc.terms.filter((term) => !fields.terms[term]?.trim());
}

const slug = (s: string) =>
  s
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function pdfFileName(doc: DocumentDetail, fields: DocumentFields): string {
  const companies = doc.parties.map((role) => slug(fields.parties[role]?.company ?? "")).filter(Boolean);
  return [slug(doc.name), ...companies].join("_") + ".pdf";
}
