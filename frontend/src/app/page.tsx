import { AppShell } from "@/components/AppShell";
import { DocumentWorkspace } from "@/components/DocumentWorkspace";
import { loadTemplate } from "@/lib/nda/loadTemplate";

export default async function Home() {
  const template = await loadTemplate();

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="mb-8 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Draft a legal agreement</h1>
          <p className="mt-2 text-slate-600">
            Chat with the assistant to draft an agreement from the Common Paper standard templates.
            The preview fills in as you go, and you can download the completed agreement as a PDF.
          </p>
        </header>
        <DocumentWorkspace ndaTemplate={template} />
      </main>
    </AppShell>
  );
}
