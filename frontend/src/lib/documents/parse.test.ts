import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseInline, parseTerms } from "./parse";

const TEMPLATES = path.join(__dirname, "..", "..", "..", "..", "templates");
const GENERIC = [
  "AI-Addendum.md",
  "BAA.md",
  "CSA.md",
  "DPA.md",
  "Design-Partner-Agreement.md",
  "PSA.md",
  "Partnership-Agreement.md",
  "Pilot-Agreement.md",
  "SLA.md",
  "Software-License-Agreement.md",
];

describe("parseInline", () => {
  it("turns linked terms into terms and drops anchor-only spans", () => {
    expect(
      parseInline(
        '<span id="2.1.a"></span>During the <span class="orderform_link">Pilot Period</span>, ' +
          '<span id="5.3.a">if</span> **"Agreement"** see [site](https://x.test).',
      ),
    ).toEqual([
      { type: "text", text: "During the " },
      { type: "term", text: "Pilot Period" },
      { type: "text", text: ", if " },
      { type: "bold", text: '"Agreement"' },
      { type: "text", text: " see " },
      { type: "link", text: "site", href: "https://x.test" },
      { type: "text", text: "." },
    ]);
  });
});

describe("parseTerms", () => {
  it("nests numbered clauses by indentation and pulls out headings", () => {
    const parsed = parseTerms(
      [
        "# Pilot Agreement",
        "",
        '1. <span class="header_2" id="1">Pilot Access</span>',
        '    1. <span class="header_3" id="1.1">Access and Use.</span>  You may use it.',
        "    2. Plain sub-clause.",
        "        a. if the other party fails;",
        "        b. upon notice.",
        "2. Second clause.",
      ].join("\n"),
    );

    expect(parsed.title).toBe("Pilot Agreement");
    const [first, second] = parsed.clauses;
    expect(first).toMatchObject({ label: "1.", heading: "Pilot Access", body: [] });
    expect(first.children[0]).toMatchObject({
      label: "1.1.",
      heading: "Access and Use.",
      body: [{ type: "text", text: "You may use it." }],
    });
    expect(first.children[1].children.map((c) => c.label)).toEqual(["(a)", "(b)"]);
    expect(second).toMatchObject({ label: "2.", body: [{ type: "text", text: "Second clause." }] });
  });

  it("rejects lines it does not recognise", () => {
    expect(() => parseTerms("# T\n\n1. ok\nstray paragraph")).toThrow(/stray paragraph/);
  });

  it.each(GENERIC)("parses the real %s template", (file) => {
    const parsed = parseTerms(readFileSync(path.join(TEMPLATES, file), "utf8"));

    expect(parsed.title).toBeTruthy();
    expect(parsed.clauses.length).toBeGreaterThan(0);
  });
});
