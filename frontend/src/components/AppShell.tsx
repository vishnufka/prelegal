"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchMe, signOut, type User } from "@/lib/auth";
import { savesSettled } from "@/lib/drafts";
import { SiteFooter } from "./SiteFooter";
import { Wordmark } from "./Wordmark";

const NAV = [
  { href: "/app/", label: "New document" },
  { href: "/documents/", label: "My documents" },
];

/**
 * Signed-in frame around the app: header with navigation and the user, and the footer.
 * Sends visitors who aren't signed in to the sign-in page.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchMe()
      .then((current) => (current ? setUser(current) : router.replace("/login/")))
      .catch(() => setError(true));
  }, [router]);

  async function logOut() {
    await savesSettled(); // Finish saving the open draft while still signed in.
    await signOut().catch(() => {});
    router.replace("/login/");
  }

  if (error) {
    return (
      <p role="alert" className="p-8 text-center text-sm text-slate-700">
        Prelegal can’t reach its server. Check your connection and reload the page.
      </p>
    );
  }
  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-4 border-brand-yellow bg-brand-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
          <Wordmark href="/app/" inverted />
          <nav aria-label="Main" className="flex gap-1 text-sm">
            {NAV.map(({ href, label }) => {
              const active = pathname === href || pathname === href.slice(0, -1);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-1.5 font-medium transition ${
                    active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <span className="hidden text-white/80 sm:inline">
              <span className="sr-only">Signed in as </span>
              {user.name}
            </span>
            <button
              type="button"
              onClick={logOut}
              className="rounded-md border border-white/40 px-3 py-1.5 font-medium transition hover:bg-white/10"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
