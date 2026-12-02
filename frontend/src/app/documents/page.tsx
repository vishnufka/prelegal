import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { DraftList } from "@/components/DraftList";

export const metadata: Metadata = { title: "My documents | Prelegal" };

export default function DocumentsPage() {
  return (
    <AppShell>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <DraftList />
      </main>
    </AppShell>
  );
}
