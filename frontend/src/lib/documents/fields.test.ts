import { describe, expect, it } from "vitest";
import { blankTerms, emptyFields, missingFields, pdfFileName } from "./fields";
import type { DocumentDetail } from "./types";

const doc: DocumentDetail = {
  id: "pilot-agreement",
  name: "Pilot Agreement",
  description: "",
  parties: ["Customer", "Provider"],
  terms: ["Pilot Period", "Governing Law"],
  template: "",
};

describe("generic document fields", () => {
  it("starts blank", () => {
    expect(emptyFields(doc)).toEqual({
      parties: {
        Customer: { name: "", title: "", company: "", noticeAddress: "" },
        Provider: { name: "", title: "", company: "", noticeAddress: "" },
      },
      terms: { "Pilot Period": "", "Governing Law": "" },
    });
  });

  it("requires each party's company and lists blank terms", () => {
    const fields = emptyFields(doc);
    fields.parties.Customer.company = "Acme";
    fields.terms["Pilot Period"] = "90 days";

    expect(missingFields(doc, fields)).toEqual(["Provider company"]);
    expect(blankTerms(doc, fields)).toEqual(["Governing Law"]);
  });

  it("names the PDF after the document and companies", () => {
    const fields = emptyFields(doc);
    fields.parties.Customer.company = "Acme, Inc.";
    fields.parties.Provider.company = "Globex";

    expect(pdfFileName(doc, fields)).toBe("Pilot-Agreement_Acme-Inc_Globex.pdf");
  });
});
