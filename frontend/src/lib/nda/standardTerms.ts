import type { CoverPageText, Segment, StandardTerms, StandardTermsSection } from "./types";

// Matches the inline markup used in Common Paper templates: **bold**,
// <span class="coverpage_link">Term</span>, and [text](url) links.
const INLINE_PATTERN =
  /\*\*(.+?)\*\*|<span class="coverpage_link">(.+?)<\/span>|\[([^\]]+)\]\(([^)]+)\)/g;

// A numbered section such as: 1. **Introduction**. Body text...
const SECTION_PATTERN = /^(\d+)\.\s+\*\*(.+?)\*\*\.?\s*(.*)$/;

const ATTRIBUTION_PREFIX = "Common Paper";

/** Splits a line of template markdown into typed inline segments. */
export function parseInline(line: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(INLINE_PATTERN)) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", text: line.slice(lastIndex, match.index) });
    }
    const [, bold, term, linkText, href] = match;
    if (bold !== undefined) segments.push({ type: "bold", text: bold });
    else if (term !== undefined) segments.push({ type: "term", text: term });
    else segments.push({ type: "link", text: linkText, href });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    segments.push({ type: "text", text: line.slice(lastIndex) });
  }
  return segments;
}

const nonEmptyLines = (markdown: string) =>
  markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * Parses the Common Paper Mutual NDA standard terms markdown
 * (templates/Mutual-NDA.md) into numbered sections plus the attribution line.
 * Throws on any unrecognised line so template changes can't silently corrupt
 * the legal text.
 */
export function parseStandardTerms(markdown: string): StandardTerms {
  let heading = "Standard Terms";
  const sections: StandardTermsSection[] = [];
  let attribution: Segment[] | null = null;

  for (const line of nonEmptyLines(markdown)) {
    if (attribution) {
      throw new Error(`Unexpected content after attribution in standard terms: "${line}"`);
    }

    const section = SECTION_PATTERN.exec(line);
    if (line.startsWith("# ")) {
      heading = line.slice(2).trim();
    } else if (section) {
      const [, number, title, body] = section;
      sections.push({ number: Number(number), title, body: parseInline(body) });
    } else if (line.startsWith(ATTRIBUTION_PREFIX)) {
      attribution = parseInline(line);
    } else {
      throw new Error(`Unrecognised line in standard terms template: "${line}"`);
    }
  }

  if (sections.length === 0) throw new Error("No sections found in standard terms template");
  if (!attribution) throw new Error("No attribution line found in standard terms template");
  return { heading, sections, attribution };
}

/**
 * Extracts the fixed wording from the cover page template
 * (templates/Mutual-NDA-coverpage.md): the "Using this MNDA" intro paragraph
 * and the closing attribution line. The fill-in fields come from the form.
 */
export function parseCoverPageText(markdown: string): CoverPageText {
  const lines = nonEmptyLines(markdown);
  const usingHeading = lines.findIndex((line) => /^##\s+USING THIS/i.test(line));
  const introLine = usingHeading >= 0 ? lines[usingHeading + 1] : undefined;
  const attributionLine = lines.at(-1);

  if (!introLine || introLine.startsWith("#")) {
    throw new Error("Cover page template is missing its introduction paragraph");
  }
  if (!attributionLine?.startsWith(ATTRIBUTION_PREFIX)) {
    throw new Error("Cover page template is missing its attribution line");
  }
  return { intro: parseInline(introLine), attribution: parseInline(attributionLine) };
}
