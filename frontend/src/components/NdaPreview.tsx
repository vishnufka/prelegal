import { SIGNING_STATEMENT, type CoverPage, type Fillable } from "@/lib/nda/coverPage";
import type { NdaTemplate, Segment } from "@/lib/nda/types";

function Placeholder({ label }: { label: string }) {
  return (
    <span className="rounded bg-amber-100 px-1 text-amber-800 not-italic">[{label}]</span>
  );
}

function Value({ value, placeholder }: { value: Fillable; placeholder: string }) {
  return value ? <>{value}</> : <Placeholder label={placeholder} />;
}

function Segments({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((s, i) => {
        switch (s.type) {
          case "bold":
            return <strong key={i}>{s.text}</strong>;
          case "term":
            return (
              <span key={i} className="underline decoration-slate-400 decoration-dotted underline-offset-2">
                {s.text}
              </span>
            );
          case "link":
            return (
              <a key={i} href={s.href} target="_blank" rel="noreferrer" className="text-indigo-700 underline">
                {s.text}
              </a>
            );
          default:
            return <span key={i}>{s.text}</span>;
        }
      })}
    </>
  );
}

/** On-screen rendering of the completed Mutual NDA (cover page + standard terms). */
export function NdaPreview({ coverPage, template }: { coverPage: CoverPage; template: NdaTemplate }) {
  const { coverPageText, terms } = template;
  return (
    <article className="space-y-8 font-serif text-[15px] leading-relaxed text-slate-900">
      <section className="space-y-5">
        <h2 className="text-center text-2xl font-bold">Mutual Non-Disclosure Agreement</h2>
        <p className="text-sm text-slate-700">
          <Segments segments={coverPageText.intro} />
        </p>

        <dl className="space-y-4">
          {coverPage.fields.map((field) => (
            <div key={field.heading}>
              <dt className="font-bold">
                {field.heading}
                {field.description && (
                  <span className="ml-2 font-sans text-xs font-normal text-slate-500">
                    {field.description}
                  </span>
                )}
              </dt>
              <dd className="whitespace-pre-wrap">
                <Value value={field.value} placeholder={field.placeholder} />
              </dd>
            </div>
          ))}
        </dl>

        <p>{SIGNING_STATEMENT}</p>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-1/4 border border-slate-300 p-2" />
                <th className="border border-slate-300 p-2">PARTY 1</th>
                <th className="border border-slate-300 p-2">PARTY 2</th>
              </tr>
            </thead>
            <tbody>
              {coverPage.partyRows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="border border-slate-300 p-2 text-left align-top font-semibold">
                    {row.label}
                    {row.description && (
                      <span className="block font-sans text-xs font-normal text-slate-500">
                        {row.description}
                      </span>
                    )}
                  </th>
                  {row.values.map((value, i) => (
                    <td key={i} className={`border border-slate-300 p-2 align-top ${row.signingOnly ? "h-10" : ""}`}>
                      {row.signingOnly ? null : <Value value={value} placeholder={row.label} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          <Segments segments={coverPageText.attribution} />
        </p>
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-8">
        <h2 className="text-center text-xl font-bold">{terms.heading}</h2>
        <ol className="space-y-3">
          {terms.sections.map((section) => (
            <li key={section.number}>
              {section.number}. <strong>{section.title}</strong>. <Segments segments={section.body} />
            </li>
          ))}
        </ol>
        <p className="text-xs text-slate-500">
          <Segments segments={terms.attribution} />
        </p>
      </section>
    </article>
  );
}
