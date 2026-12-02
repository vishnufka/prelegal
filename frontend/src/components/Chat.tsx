"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/chat";
import { inputClass, primaryButton } from "./styles";

interface ChatProps {
  messages: ChatMessage[];
  pending: boolean;
  error: string | null;
  /** Sends a message; resolves false if it failed, so the text is put back for a retry. */
  onSend: (text: string) => Promise<boolean>;
}

/** The conversation with the assistant. */
export function Chat({ messages, pending, error, onSend }: ChatProps) {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = input.trim();
    if (!text || pending) return;
    setInput("");
    if (!(await onSend(text))) setInput(text);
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
          placeholder="Type your message…"
          className={`${inputClass} flex-1 resize-none`}
        />
        <button
          type="submit"
          disabled={pending || !input.trim()}
          className={primaryButton}
        >
          Send
        </button>
      </form>
    </div>
  );
}
