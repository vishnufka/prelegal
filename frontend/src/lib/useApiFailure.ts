"use client";

import { useRouter } from "next/navigation";
import { isUnauthorized } from "./api";

/** Handles a failed API call: back to sign-in if the session has ended, otherwise show the message. */
export function useApiFailure(setError: (message: string) => void) {
  const router = useRouter();
  return (e: unknown) => {
    if (isUnauthorized(e)) router.replace("/login/");
    else setError(e instanceof Error ? e.message : String(e));
  };
}
