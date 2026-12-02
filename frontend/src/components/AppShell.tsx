"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getUser, signOut, type User } from "@/lib/session";

/**
 * Signed-in frame around the app: a header with the user's name and "Log out".
 * Sends visitors who haven't signed in to the login page.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Storage is only available in the browser, so read it after mount.
  useEffect(() => {
    const current = getUser(localStorage);
    if (current) setUser(current);
    else router.replace("/login/");
  }, [router]);

  function logOut() {
    signOut(localStorage);
    router.replace("/login/");
  }

  if (!user) return null;

  return (
    <>
      <header className="border-b-4 border-brand-yellow bg-brand-navy text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="text-lg font-bold tracking-tight">Prelegal</span>
          <div className="flex items-center gap-4 text-sm">
            <span aria-label="Signed in as">{user.name}</span>
            <button
              type="button"
              onClick={logOut}
              className="rounded-md border border-white/40 px-3 py-1.5 font-medium transition hover:bg-white/10"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
