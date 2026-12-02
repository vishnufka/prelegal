import type { Fillable } from "@/lib/nda/coverPage";
import type { Segment } from "@/lib/nda/types";

// Shared pieces of the on-screen document previews.

export function Placeholder({ label }: { label: string }) {
  return (
    <span className="rounded bg-amber-100 px-1 text-amber-800 not-italic">[{label}]</span>
  );
}

export function Value({ value, placeholder }: { value: Fillable; placeholder: string }) {
  return value ? <>{value}</> : <Placeholder label={placeholder} />;
}

export function Segments({ segments }: { segments: Segment[] }) {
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
              <a key={i} href={s.href} target="_blank" rel="noreferrer" className="text-brand-blue underline">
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
