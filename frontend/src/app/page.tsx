import Link from "next/link";
import { Catalog } from "@/components/Catalog";
import { SiteFooter } from "@/components/SiteFooter";
import { primaryButton } from "@/components/styles";
import { Wordmark } from "@/components/Wordmark";

const STEPS = [
  {
    title: "Describe what you need",
    body: "In your own words: who the parties are and what the deal is. The assistant picks the right standard agreement.",
  },
  {
    title: "Answer a few questions",
    body: "It asks about one or two terms at a time, explains them, and suggests typical values when you’re unsure.",
  },
  {
    title: "Review and download",
    body: "Watch the agreement fill in beside the chat, then download a PDF to send for legal review.",
  },
];

const COVER_PAGE: [string, string | null][] = [
  ["Provider", "Brightloop, Inc."],
  ["Customer", "Northwind Traders"],
  ["Pilot Period", "90 days"],
  ["Governing Law", "Delaware"],
  ["Effective Date", null],
];

const primary = `${primaryButton} px-5 py-2.5`;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Wordmark />
        <nav aria-label="Account" className="flex items-center gap-2 text-sm">
          <Link href="/login/" className="rounded-md px-3 py-2 font-medium text-brand-navy hover:bg-white">
            Sign in
          </Link>
          <Link href="/signup/" className={primary}>
            Create account
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-2 lg:pt-16">
          <div>
            <h1 className="font-serif text-5xl font-bold leading-[1.05] tracking-tight text-brand-navy sm:text-6xl">
              Describe the deal. Get the contract.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
              Prelegal drafts Common Paper standard agreements from a conversation. Tell it what you’re agreeing
              to, and it fills in the parties and key terms as you talk.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/signup/" className={primary}>
                Start drafting
              </Link>
              <Link href="/login/" className="text-sm font-medium text-brand-blue hover:underline">
                I already have an account
              </Link>
            </div>
          </div>

          <figure aria-label="Example: a request and the pilot agreement it fills in" className="relative">
            <p className="ml-auto max-w-sm rounded-2xl rounded-br-sm bg-brand-blue px-4 py-3 text-sm text-white shadow-md">
              We’re Brightloop. Our customer Northwind wants a 90-day pilot of our platform, under Delaware law.
            </p>
            <div className="relative mt-4 rounded-sm bg-white p-8 shadow-[0_1px_2px_rgba(3,33,71,0.08),0_12px_32px_-8px_rgba(3,33,71,0.18)] sm:p-10">
              <span aria-hidden className="absolute right-0 top-0 h-8 w-8 bg-gradient-to-bl from-mist to-white" />
              <p className="text-center font-serif text-xl font-bold text-brand-navy">Pilot Agreement</p>
              <p className="mt-1 text-center font-serif text-sm text-slate-500">Cover Page</p>
              <dl className="mt-6 space-y-3 font-serif text-[15px]">
                {COVER_PAGE.map(([term, value]) => (
                  <div key={term} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-slate-100 pb-2">
                    <dt className="font-bold text-slate-800">{term}</dt>
                    <dd>
                      {value ? (
                        <span className="highlight text-slate-900">{value}</span>
                      ) : (
                        <span className="text-slate-400">[{term}]</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </figure>
        </section>

        <section aria-labelledby="how" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="how" className="font-serif text-3xl font-bold tracking-tight text-brand-navy">
              How it works
            </h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span aria-hidden className="font-serif text-4xl font-bold text-brand-yellow">
                    {i + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-brand-navy">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="catalog" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="catalog" className="font-serif text-3xl font-bold tracking-tight text-brand-navy">
            Agreements you can draft
          </h2>
          <p className="mt-3 max-w-2xl text-slate-600">
            Each one is a Common Paper standard agreement, written by lawyers and free to use under CC BY 4.0.
          </p>
          <div className="mt-10">
            <Catalog />
          </div>
        </section>

        <section className="bg-brand-navy">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-12 sm:px-6">
            <p className="max-w-xl font-serif text-2xl text-white">
              Your next NDA is a sentence away.
            </p>
            <Link
              href="/signup/"
              className="rounded-md bg-brand-yellow px-5 py-2.5 text-sm font-semibold text-brand-navy shadow-sm transition hover:bg-brand-yellow/90"
            >
              Create an account
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
