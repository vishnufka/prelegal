import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { WorkspacePage } from "@/components/WorkspacePage";
import { loadTemplate } from "@/lib/nda/loadTemplate";

export const metadata: Metadata = { title: "Draft a document | Prelegal" };

export default async function AppPage() {
  const template = await loadTemplate();

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="mb-6 max-w-3xl">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-brand-navy">Draft a legal agreement</h1>
          <p className="mt-2 text-slate-600">
            Tell the assistant what you need. The preview fills in as you talk, and your draft is saved to My
            documents as you go.
          </p>
        </header>
        {/* The workspace reads ?draft= from the URL, which a static page only knows in the browser. */}
        <Suspense>
          <WorkspacePage ndaTemplate={template} />
        </Suspense>
      </main>
    </AppShell>
  );
}
