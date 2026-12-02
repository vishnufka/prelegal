import { AppShell } from "@/components/AppShell";
import { NdaCreator } from "@/components/NdaCreator";
import { loadTemplate } from "@/lib/nda/loadTemplate";

export default async function Home() {
  const template = await loadTemplate();

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <header className="mb-8 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Mutual NDA Creator</h1>
          <p className="mt-2 text-slate-600">
            Fill in the key terms to generate a Mutual Non-Disclosure Agreement based on the Common
            Paper Mutual NDA (v1.0). The preview updates as you type, and you can download the
            completed agreement as a PDF.
          </p>
        </header>
        <NdaCreator template={template} />
      </main>
    </AppShell>
  );
}
