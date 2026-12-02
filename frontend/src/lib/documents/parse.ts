import type { Segment } from "@/lib/nda/types";
import type { Clause, ParsedTerms } from "./types";

// Inline markup in the Common Paper standard terms: **bold**, linked defined terms
// (<span class="orderform_link">Customer</span>), other spans (anchors, kept as plain
// text), [text](url) links and <https://...> autolinks.
const INLINE =
  /\*\*(.+?)\*\*|<span class="[a-z]+_link"[^>]*>(.*?)<\/span>|<span[^>]*>(.*?)<\/span>|\[([^\]]+)\]\(([^)]+)\)|<(https?:\/\/[^>]+)>/g;

// A list item: "1. text", "    2. text", "        a. text", or roman "ii. text".
const ITEM = /^( *)(\d+|[a-z]+)\.\s+(.*)$/;

// A clause heading at the start of an item: <span class="header_3" id="1.1">Access.</span>
const HEADING = /^<span class="header_[23]"[^>]*>(.*?)<\/span>\s*/;

export function parseInline(text: string): Segment[] {
  const segments: Segment[] = [];
  const pushText = (t: string) => {
    if (!t) return;
    const last = segments.at(-1);
    if (last?.type === "text") last.text += t;
    else segments.push({ type: "text", text: t });
  };

  let lastIndex = 0;
  for (const match of text.matchAll(INLINE)) {
    pushText(text.slice(lastIndex, match.index));
    const [, bold, term, spanText, linkText, href, autolink] = match;
    if (bold !== undefined) segments.push({ type: "bold", text: bold });
    else if (term !== undefined) segments.push({ type: "term", text: term });
    else if (spanText !== undefined) pushText(spanText);
    else if (linkText !== undefined) segments.push({ type: "link", text: linkText, href });
    else segments.push({ type: "link", text: autolink, href: autolink });
    lastIndex = match.index + match[0].length;
  }
  pushText(text.slice(lastIndex));
  return segments;
}

function label(marker: string, parent: Clause | undefined): string {
  if (/^[a-z]+$/.test(marker)) return `(${marker})`;
  return parent ? `${parent.label}${marker}.` : `${marker}.`;
}

/**
 * Parses a generic Common Paper standard terms template (a "# Title" then nested
 * numbered clauses). Throws on any unrecognised line so template changes can't
 * silently drop legal text.
 */
export function parseTerms(markdown: string): ParsedTerms {
  let title = "";
  const clauses: Clause[] = [];
  // Open clauses from the top level down, with the indentation of each.
  const stack: { indent: number; clause: Clause }[] = [];

  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith("# ")) {
      title = line.slice(2).trim();
      continue;
    }
    const item = ITEM.exec(line);
    if (!item) throw new Error(`Unrecognised line in template: "${line.trim()}"`);

    const [, spaces, marker, rest] = item;
    while (stack.length && stack.at(-1)!.indent >= spaces.length) stack.pop();
    const parent = stack.at(-1)?.clause;

    const heading = HEADING.exec(rest);
    const clause: Clause = {
      label: label(marker, parent),
      ...(heading && { heading: heading[1] }),
      body: parseInline(heading ? rest.slice(heading[0].length) : rest),
      children: [],
    };
    (parent ? parent.children : clauses).push(clause);
    stack.push({ indent: spaces.length, clause });
  }

  if (!title || clauses.length === 0) throw new Error("Template has no title or no clauses");
  return { title, clauses };
}
