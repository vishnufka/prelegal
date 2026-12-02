import { DISCLAIMER } from "@/lib/disclaimer";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6 md:flex-row md:justify-between md:gap-8">
        <p className="max-w-2xl">{DISCLAIMER}</p>
        <p className="shrink-0">
          Templates by{" "}
          <a href="https://commonpaper.com" className="text-brand-blue hover:underline">
            Common Paper
          </a>
          , licensed CC BY 4.0.
        </p>
      </div>
    </footer>
  );
}
