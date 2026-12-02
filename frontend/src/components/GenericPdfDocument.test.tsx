import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { GenericPdfDocument } from "./GenericPdfDocument";
import { emptyFields } from "@/lib/documents/fields";
import { parseTerms } from "@/lib/documents/parse";
import type { DocumentDetail } from "@/lib/documents/types";

describe("GenericPdfDocument", () => {
  it("renders a multi-page PDF from the real CSA template", async () => {
    const template = readFileSync(path.join(__dirname, "..", "..", "..", "templates", "CSA.md"), "utf8");
    const doc: DocumentDetail = {
      id: "csa",
      name: "Cloud Service Agreement",
      description: "",
      parties: ["Customer", "Provider"],
      terms: ["Governing Law", "Subscription Period"],
      template,
    };
    const fields = emptyFields(doc);
    fields.parties.Customer.company = "Acme, Inc.";
    fields.terms["Governing Law"] = "Delaware";

    const buffer = await renderToBuffer(
      <GenericPdfDocument doc={doc} terms={parseTerms(template)} fields={fields} />,
    );

    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buffer.toString("latin1").match(/\/Type \/Page\b/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
