"use client";

import type { DocumentDetail, DocumentFields } from "@/lib/documents/types";
import type { Party } from "@/lib/nda/types";
import { inputClass } from "./styles";


const PARTY_INPUTS: [keyof Party, string][] = [
  ["company", "Company"],
  ["name", "Signer name"],
  ["title", "Signer title"],
  ["noticeAddress", "Notice address (email or postal)"],
];

interface GenericFormProps {
  doc: DocumentDetail;
  fields: DocumentFields;
  onChange: (fields: DocumentFields) => void;
}

/** Hand-editing of a generic document's parties and key terms. */
export function GenericForm({ doc, fields, onChange }: GenericFormProps) {
  const setParty = (role: string, key: keyof Party, value: string) =>
    onChange({ ...fields, parties: { ...fields.parties, [role]: { ...fields.parties[role], [key]: value } } });
  const setTerm = (term: string, value: string) =>
    onChange({ ...fields, terms: { ...fields.terms, [term]: value } });

  return (
    <div className="space-y-4">
      {doc.parties.map((role) => (
        <fieldset key={role} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <legend className="px-1 text-sm font-semibold text-brand-navy">{role}</legend>
          {PARTY_INPUTS.map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className="text-sm font-medium text-slate-800">{label}</span>
              <input
                value={fields.parties[role]?.[key] ?? ""}
                onChange={(e) => setParty(role, key, e.target.value)}
                className={inputClass}
              />
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <legend className="px-1 text-sm font-semibold text-brand-navy">Key terms</legend>
        {doc.terms.map((term) => (
          <label key={term} className="block space-y-1">
            <span className="text-sm font-medium text-slate-800">{term}</span>
            <textarea
              rows={1}
              value={fields.terms[term] ?? ""}
              onChange={(e) => setTerm(term, e.target.value)}
              className={inputClass}
            />
          </label>
        ))}
      </fieldset>
    </div>
  );
}
