import type { Clause, DocumentDetail, DocumentFields, ParsedTerms } from "@/lib/documents/types";
import { Segments, Value } from "./Segments";

/** Party rows of the signature table: [label, value for a party, or null if signed by hand]. */
export const PARTY_ROWS: [string, ((p: DocumentFields["parties"][string]) => string) | null][] = [
  ["Signature", null],
  ["Print Name", (p) => p.name],
  ["Title", (p) => p.title],
  ["Company", (p) => p.company],
  ["Notice Address", (p) => p.noticeAddress],
  ["Date", null],
];

function ClauseList({ clauses }: { clauses: Clause[] }) {
  return (
    <ol className="space-y-2">
      {clauses.map((clause) => (
        <li key={clause.label}>
          <span className="mr-1">{clause.label}</span>
          {clause.heading && <strong className="mr-1">{clause.heading}</strong>}
          <Segments segments={clause.body} />
          {clause.children.length > 0 && (
            <div className="mt-2 pl-6">
              <ClauseList clauses={clause.children} />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

interface GenericPreviewProps {
  doc: DocumentDetail;
  terms: ParsedTerms;
  fields: DocumentFields;
}

/** On-screen rendering of a generic document: a Key Terms cover page, then its standard terms. */
export function GenericPreview({ doc, terms, fields }: GenericPreviewProps) {
  return (
    <article className="space-y-8 font-serif text-[15px] leading-relaxed text-slate-900">
      <section className="space-y-5">
        <h2 className="text-center text-2xl font-bold">{doc.name}</h2>
        <h3 className="font-sans text-sm font-semibold uppercase tracking-wide text-slate-500">Key Terms</h3>
        <dl className="space-y-3">
          {doc.terms.map((term) => (
            <div key={term}>
              <dt className="font-bold">{term}</dt>
              <dd className="whitespace-pre-wrap">
                <Value value={fields.terms[term]?.trim() || null} placeholder={term} />
              </dd>
            </div>
          ))}
        </dl>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-1/4 border border-slate-300 p-2" />
                {doc.parties.map((role) => (
                  <th key={role} className="border border-slate-300 p-2 uppercase">
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PARTY_ROWS.map(([label, pick]) => (
                <tr key={label}>
                  <th scope="row" className="border border-slate-300 p-2 text-left align-top font-semibold">
                    {label}
                  </th>
                  {doc.parties.map((role) => (
                    <td key={role} className={`border border-slate-300 p-2 align-top ${pick ? "" : "h-10"}`}>
                      {pick && <Value value={pick(fields.parties[role])?.trim() || null} placeholder={label} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-8">
        <h2 className="text-center text-xl font-bold">{terms.title}</h2>
        <ClauseList clauses={terms.clauses} />
      </section>
    </article>
  );
}
