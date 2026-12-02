"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchMe, signIn, signUp } from "@/lib/auth";
import { Wordmark } from "./Wordmark";
import { inputClass, primaryButton } from "./styles";

const COPY = {
  signin: {
    heading: "Welcome back",
    intro: "Sign in to pick up your drafts where you left off.",
    submit: "Sign in",
    working: "Signing in…",
    switchText: "New to Prelegal?",
    switchLink: { href: "/signup/", label: "Create an account" },
  },
  signup: {
    heading: "Create your account",
    intro: "Draft agreements by chatting, and keep every draft in one place.",
    submit: "Create account",
    working: "Creating account…",
    switchText: "Already have an account?",
    switchLink: { href: "/login/", label: "Sign in" },
  },
};

/** Sign-in and sign-up share one split layout: what Prelegal does on the left, the form on the right. */
export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const copy = COPY[mode];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  // Already signed in: go straight to the app.
  useEffect(() => {
    fetchMe()
      .then((user) => user && router.replace("/app/"))
      .catch(() => {});
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setWorking(true);
    try {
      if (mode === "signup") await signUp({ name, email, password });
      else await signIn({ email, password });
      router.replace("/app/");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setWorking(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[5fr_7fr]">
      <aside className="hidden flex-col justify-between bg-brand-navy p-12 text-white lg:flex">
        <Wordmark inverted />
        <div className="max-w-md">
          <p className="font-serif text-3xl leading-snug">
            “A pilot with Northwind, under Delaware law, for ninety days.”
          </p>
          <p className="mt-4 text-white/70">
            Say what you need in your own words. Prelegal picks the right Common Paper agreement and fills it
            in as you talk.
          </p>
        </div>
        <ul className="space-y-2 text-sm text-white/80">
          <li>11 standard agreements, from NDAs to data processing</li>
          <li>Live preview and PDF download</li>
          <li>Every draft saved to your account</li>
        </ul>
      </aside>

      <div className="flex flex-col items-center justify-center px-4 py-12">
        <div className="mb-8 lg:hidden">
          <Wordmark />
        </div>
        <div className="w-full max-w-sm">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-brand-navy">{copy.heading}</h1>
          <p className="mt-2 text-sm text-slate-600">{copy.intro}</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "signup" && (
              <Field label="Full name" id="name">
                <input
                  id="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </Field>
            )}
            <Field label="Email" id="email">
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Password" id="password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
              <input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={mode === "signup" ? 8 : undefined}
                aria-describedby={mode === "signup" ? "password-hint" : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </Field>

            {error && (
              <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={working}
              className={`${primaryButton} w-full py-2.5`}
            >
              {working ? copy.working : copy.submit}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            {copy.switchText}{" "}
            <Link href={copy.switchLink.href} className="font-medium text-brand-blue hover:underline">
              {copy.switchLink.label}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-800">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}
