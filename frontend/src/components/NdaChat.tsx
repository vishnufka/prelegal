"use client";

import { useEffect, useRef, useState } from "react";
import { sendChat, type ChatMessage } from "@/lib/nda/chat";
import type { NdaFormData } from "@/lib/nda/types";

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I’ll help you put together a Mutual Non-Disclosure Agreement. To start, who are the two parties, and what’s the NDA for?",
};

interface NdaChatProps {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
  /** Called when a request to the assistant starts or finishes. */
  onPendingChange?: (pending: boolean) => void;
}

/** Free-form chat with the AI, which asks about the NDA and fills in its fields. */
export function NdaChat({ data, onChange, onPendingChange }: NdaChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending]);

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || pending) return;

    const history: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(history);
    setInput("");
    setError(null);
    setPending(true);
    try {
      const turn = await sendChat(history, data);
      setMessages([...history, { role: "assistant", content: turn.reply }]);
      onChange(turn.fields);
    } catch (e) {
      // Put the unsent text back so the user can retry.
      setMessages(messages);
      setInput(text);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-white">
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with the assistant"
        className="flex max-h-[60vh] min-h-72 flex-col gap-3 overflow-y-auto p-4"
      >
        {messages.map((m, i) => (
          <p
            key={i}
            className={
              m.role === "user"
                ? "max-w-[85%] self-end whitespace-pre-wrap rounded-lg bg-brand-blue px-3 py-2 text-sm text-white"
                : "max-w-[85%] self-start whitespace-pre-wrap rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-900"
            }
          >
            <span className="sr-only">{m.role === "user" ? "You: " : "Assistant: "}</span>
            {m.content}
          </p>
        ))}
        {pending && <p className="self-start text-sm text-brand-gray">Thinking…</p>}
        <div ref={endRef} />
      </div>

      {error && (
        <p role="alert" className="border-t border-slate-200 px-4 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-200 p-3">
        <label htmlFor="chat-input" className="sr-only">
          Message the assistant
        </label>
        <textarea
          id="chat-input"
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends; Shift+Enter adds a line. Ignore Enter that confirms IME composition.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Type your answer…"
          className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
        />
        <button
          type="submit"
          disabled={pending || !input.trim()}
          className="rounded-md bg-brand-purple px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-purple/90 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Send
        </button>
      </form>
    </div>
  );
}
