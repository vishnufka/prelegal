import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { NdaPdfDocument } from "./NdaPdfDocument";
import { buildCoverPage, createDefaultFormData } from "@/lib/nda/coverPage";
import { parseCoverPageText, parseStandardTerms } from "@/lib/nda/standardTerms";

describe("NdaPdfDocument", () => {
  it("renders a two-page PDF from the real template", async () => {
    const readTemplate = (file: string) =>
      readFileSync(path.join(__dirname, "..", "..", "..", "templates", file), "utf8");
    const template = {
      coverPageText: parseCoverPageText(readTemplate("Mutual-NDA-coverpage.md")),
      terms: parseStandardTerms(readTemplate("Mutual-NDA.md")),
    };
    const coverPage = buildCoverPage({
      ...createDefaultFormData("2026-12-01"),
      governingLaw: "Delaware",
      jurisdiction: "courts located in New Castle, DE",
      party1: { name: "Ada Lovelace", title: "CEO", company: "Acme, Inc.", noticeAddress: "ada@acme.test" },
      party2: { name: "Alan Turing", title: "CTO", company: "Globex LLC", noticeAddress: "alan@globex.test" },
    });

    const buffer = await renderToBuffer(<NdaPdfDocument coverPage={coverPage} template={template} />);

    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buffer.toString("latin1").match(/\/Type \/Page\b/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
