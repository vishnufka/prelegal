import { describe, expect, it } from "vitest";
import {
  buildCoverPage,
  createDefaultFormData,
  formatDate,
  missingFields,
  pdfFileName,
  todayIso,
} from "./coverPage";
import type { NdaFormData } from "./types";

function completeData(overrides: Partial<NdaFormData> = {}): NdaFormData {
  return {
    ...createDefaultFormData("2026-12-01"),
    governingLaw: "Delaware",
    jurisdiction: "courts located in New Castle, DE",
    party1: { name: "Ada Lovelace", title: "CEO", company: "Acme, Inc.", noticeAddress: "ada@acme.test" },
    party2: { name: "Alan Turing", title: "CTO", company: "Globex LLC", noticeAddress: "" },
    ...overrides,
  };
}

const field = (data: NdaFormData, heading: string) =>
  buildCoverPage(data).fields.find((f) => f.heading === heading)!;

describe("formatDate / todayIso", () => {
  it("formats ISO dates without time zone drift", () => {
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
  });

  it("returns empty for invalid input", () => {
    expect(formatDate("")).toBe("");
    expect(formatDate("not-a-date")).toBe("");
  });

  it("produces a local YYYY-MM-DD date", () => {
    expect(todayIso(new Date(2026, 1, 3))).toBe("2026-02-03");
  });
});

describe("buildCoverPage", () => {
  it("fills in the term wording with singular and plural years", () => {
    expect(field(completeData(), "MNDA Term").value).toBe("Expires 1 year from Effective Date.");
    expect(field(completeData({ confidentialityYears: 3 }), "Term of Confidentiality").value).toMatch(
      /^3 years from Effective Date, but in the case of trade secrets/,
    );
  });

  it("uses the open-ended wording when selected", () => {
    const data = completeData({ mndaTermType: "untilTerminated", confidentialityType: "perpetuity" });
    expect(field(data, "MNDA Term").value).toBe(
      "Continues until terminated in accordance with the terms of the MNDA.",
    );
    expect(field(data, "Term of Confidentiality").value).toBe("In perpetuity.");
  });

  it("marks missing values as null so they render as placeholders", () => {
    const data = completeData({ governingLaw: "  ", mndaTermYears: Number.NaN });
    expect(field(data, "Governing Law").value).toBeNull();
    expect(field(data, "MNDA Term").value).toBeNull();
  });

  it("defaults modifications to None.", () => {
    expect(field(completeData(), "MNDA Modifications").value).toBe("None.");
  });

  it("maps both parties into the signature table and leaves signing rows blank", () => {
    const rows = buildCoverPage(completeData()).partyRows;
    expect(rows.find((r) => r.label === "Company")!.values).toEqual(["Acme, Inc.", "Globex LLC"]);
    expect(rows.find((r) => r.label === "Notice Address")!.values).toEqual(["ada@acme.test", null]);
    expect(rows.filter((r) => r.signingOnly).map((r) => r.label)).toEqual(["Signature", "Date"]);
  });
});

describe("missingFields", () => {
  it("is empty for a complete form", () => {
    expect(missingFields(completeData())).toEqual([]);
  });

  it("lists every missing required input", () => {
    expect(missingFields(createDefaultFormData())).toEqual([
      "Effective date",
      "Governing law",
      "Jurisdiction",
      "Party 1 name",
      "Party 1 company",
      "Party 2 name",
      "Party 2 company",
    ]);
  });

  it("rejects non-positive or fractional years only when that option is selected", () => {
    expect(missingFields(completeData({ mndaTermYears: 0 }))).toEqual(["MNDA term (years)"]);
    expect(missingFields(completeData({ confidentialityYears: 1.5 }))).toEqual([
      "Term of confidentiality (years)",
    ]);
    expect(missingFields(completeData({ mndaTermType: "untilTerminated", mndaTermYears: 0 }))).toEqual([]);
  });
});

describe("pdfFileName", () => {
  it("builds a safe name from the party companies", () => {
    expect(pdfFileName(completeData())).toBe("Mutual-NDA_Acme-Inc_Globex-LLC.pdf");
  });

  it("falls back when companies are blank", () => {
    expect(pdfFileName(createDefaultFormData())).toBe("Mutual-NDA.pdf");
  });
});
