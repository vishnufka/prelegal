import Link from "next/link";

/** The Prelegal logo: a folded-corner page with a highlighted line, and the name. */
export function Wordmark({ href = "/", inverted = false }: { href?: string; inverted?: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 font-serif text-xl font-bold tracking-tight ${
        inverted ? "text-white" : "text-brand-navy"
      }`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6">
        <path d="M5 2h10l5 5v15H5z" fill={inverted ? "#ffffff" : "#032147"} />
        <path d="M15 2v5h5" fill="none" stroke={inverted ? "#032147" : "#ffffff"} strokeWidth="1.2" />
        <rect x="8" y="12" width="9" height="2.6" fill="#ecad0a" />
        <rect x="8" y="16.5" width="6" height="1.4" fill={inverted ? "#032147" : "#ffffff"} opacity="0.6" />
      </svg>
      Prelegal
    </Link>
  );
}
