import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseCoverPageText, parseInline, parseStandardTerms } from "./standardTerms";

describe("parseInline", () => {
  it("splits bold, cover page terms, links and plain text", () => {
    expect(
      parseInline(
        'The (“**MNDA**”) for the <span class="coverpage_link">Purpose</span>, see [CC BY 4.0](https://example.com).',
      ),
    ).toEqual([
      { type: "text", text: "The (“" },
      { type: "bold", text: "MNDA" },
      { type: "text", text: "”) for the " },
      { type: "term", text: "Purpose" },
      { type: "text", text: ", see " },
      { type: "link", text: "CC BY 4.0", href: "https://example.com" },
      { type: "text", text: "." },
    ]);
  });

  it("returns a single text segment when there is no markup", () => {
    expect(parseInline("plain")).toEqual([{ type: "text", text: "plain" }]);
  });
});

const readTemplate = (file: string) =>
  readFileSync(path.join(__dirname, "..", "..", "..", "..", "templates", file), "utf8");

describe("parseStandardTerms", () => {
  const terms = parseStandardTerms(readTemplate("Mutual-NDA.md"));

  it("parses all 11 numbered sections of the real template in order", () => {
    expect(terms.heading).toBe("Standard Terms");
    expect(terms.sections.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(terms.sections[0].title).toBe("Introduction");
    expect(terms.sections[10].title).toBe("General");
  });

  it("strips all raw markup from the parsed text", () => {
    const allText = terms.sections.flatMap((s) => s.body.map((seg) => seg.text)).join("");
    expect(allText).not.toMatch(/<span|<\/span>|\*\*/);
  });

  it("captures cover page references as terms", () => {
    const termNames = new Set(
      terms.sections.flatMap((s) => s.body.filter((seg) => seg.type === "term").map((seg) => seg.text)),
    );
    expect(termNames).toEqual(
      new Set(["Purpose", "Effective Date", "MNDA Term", "Term of Confidentiality", "Governing Law", "Jurisdiction"]),
    );
  });

  it("keeps the CC BY 4.0 attribution with its links", () => {
    expect(terms.attribution).toContainEqual({
      type: "link",
      text: "CC BY 4.0",
      href: "https://creativecommons.org/licenses/by/4.0/",
    });
  });
});

describe("parseStandardTerms strictness", () => {
  const valid = "# Standard Terms\n\n1. **Intro**. Text.\n\nCommon Paper attribution.";

  it("accepts a well-formed template", () => {
    expect(parseStandardTerms(valid).sections).toHaveLength(1);
  });

  it("throws on unrecognised lines instead of folding them into the attribution", () => {
    expect(() => parseStandardTerms(valid.replace("1. **Intro**. Text.", "1. **Intro**. Text.\n   - a wrapped sub-item"))).toThrow(
      /Unrecognised line/,
    );
  });

  it("throws on content after the attribution", () => {
    expect(() => parseStandardTerms(`${valid}\n\n2. **Late**. Text.`)).toThrow(/after attribution/);
  });

  it("throws when there are no sections or no attribution", () => {
    expect(() => parseStandardTerms("# Standard Terms\n\nCommon Paper attribution.")).toThrow(/No sections/);
    expect(() => parseStandardTerms("1. **Intro**. Text.")).toThrow(/No attribution/);
  });
});

describe("parseCoverPageText", () => {
  it("extracts the intro paragraph with its bold terms and link from the real template", () => {
    const { intro, attribution } = parseCoverPageText(readTemplate("Mutual-NDA-coverpage.md"));
    expect(intro[0]).toEqual({ type: "text", text: "This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“" });
    expect(intro).toContainEqual({ type: "bold", text: "Standard Terms" });
    expect(intro).toContainEqual({
      type: "link",
      text: "commonpaper.com/standards/mutual-nda/1.0",
      href: "https://commonpaper.com/standards/mutual-nda/1.0",
    });
    expect(attribution).toContainEqual({
      type: "link",
      text: "CC BY 4.0",
      href: "https://creativecommons.org/licenses/by/4.0/",
    });
  });

  it("throws when the intro or attribution is missing", () => {
    expect(() => parseCoverPageText("# Title\n\nCommon Paper attribution.")).toThrow(/introduction/);
    expect(() => parseCoverPageText("## USING THIS MNDA\n\nIntro text.")).toThrow(/attribution/);
  });
});
