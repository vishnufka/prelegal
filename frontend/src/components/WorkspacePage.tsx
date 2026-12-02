"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NdaTemplate } from "@/lib/nda/types";
import { DocumentWorkspace } from "./DocumentWorkspace";

const parseId = (value: string | null) => (value && /^\d+$/.test(value) ? Number(value) : null);

/**
 * The workspace for /app/?draft=<id>. Following a link to another draft (or to a new
 * document) remounts the workspace; the workspace updating the URL itself, when it first
 * saves or starts a new draft, does not.
 */
export function WorkspacePage({ ndaTemplate }: { ndaTemplate: NdaTemplate }) {
  const param = parseId(useSearchParams().get("draft"));
  const [session, setSession] = useState({ key: 0, draftId: param });
  const shown = useRef(param);

  useEffect(() => {
    if (param === shown.current) return;
    shown.current = param;
    setSession((s) => ({ key: s.key + 1, draftId: param }));
  }, [param]);

  function onDraftChange(id: number | null) {
    shown.current = id;
    window.history.replaceState(null, "", id === null ? "/app/" : `/app/?draft=${id}`);
  }

  return (
    <DocumentWorkspace
      key={session.key}
      ndaTemplate={ndaTemplate}
      draftId={session.draftId}
      onDraftChange={onDraftChange}
    />
  );
}
