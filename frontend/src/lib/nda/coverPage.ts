import type { NdaFormData, Party } from "./types";

// Cover page fields and wording follow templates/Mutual-NDA-coverpage.md
// (Common Paper Mutual NDA v1.0); its intro and attribution are parsed from
// the template itself. Both the HTML preview and the PDF render this model.

/** Field explanations from the cover page template, shared with the form. */
export const FIELD_DESCRIPTIONS = {
  purpose: "How Confidential Information may be used",
  mndaTerm: "The length of this MNDA",
  confidentiality: "How long Confidential Information is protected",
  noticeAddress: "Use either email or postal address",
} as const;

export const SIGNING_STATEMENT =
  "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.";

export const DEFAULT_PURPOSE =
  "Evaluating whether to enter into a business relationship with the other party.";

const emptyParty = (): Party => ({ name: "", title: "", company: "", noticeAddress: "" });

export function createDefaultFormData(effectiveDate = ""): NdaFormData {
  return {
    purpose: DEFAULT_PURPOSE,
    effectiveDate,
    mndaTermType: "expires",
    mndaTermYears: 1,
    confidentialityType: "years",
    confidentialityYears: 1,
    governingLaw: "",
    jurisdiction: "",
    modifications: "",
    party1: emptyParty(),
    party2: emptyParty(),
  };
}

/** Today's date in the user's local time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const years = (n: number) => `${n} ${n === 1 ? "year" : "years"}`;
const isValidYears = (n: number) => Number.isInteger(n) && n >= 1;

/** A filled-in value, or null when the user has not supplied it yet. */
export type Fillable = string | null;

const filled = (value: string): Fillable => value.trim() || null;

export interface CoverPageField {
  heading: string;
  description?: string;
  value: Fillable;
  /** Shown in place of a missing value. */
  placeholder: string;
}

export interface PartyRow {
  label: string;
  description?: string;
  values: [Fillable, Fillable];
  /** Rows completed by hand at signing (signature, date) stay blank. */
  signingOnly?: boolean;
}

export interface CoverPage {
  fields: CoverPageField[];
  partyRows: PartyRow[];
}

export function buildCoverPage(data: NdaFormData): CoverPage {
  const mndaTerm =
    data.mndaTermType === "expires"
      ? isValidYears(data.mndaTermYears)
        ? `Expires ${years(data.mndaTermYears)} from Effective Date.`
        : null
      : "Continues until terminated in accordance with the terms of the MNDA.";

  const confidentiality =
    data.confidentialityType === "years"
      ? isValidYears(data.confidentialityYears)
        ? `${years(data.confidentialityYears)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`
        : null
      : "In perpetuity.";

  const party = (pick: (p: Party) => string): [Fillable, Fillable] => [
    filled(pick(data.party1)),
    filled(pick(data.party2)),
  ];

  return {
    fields: [
      {
        heading: "Purpose",
        description: FIELD_DESCRIPTIONS.purpose,
        value: filled(data.purpose),
        placeholder: "Purpose",
      },
      {
        heading: "Effective Date",
        value: formatDate(data.effectiveDate) || null,
        placeholder: "Effective date",
      },
      {
        heading: "MNDA Term",
        description: FIELD_DESCRIPTIONS.mndaTerm,
        value: mndaTerm,
        placeholder: "Number of years",
      },
      {
        heading: "Term of Confidentiality",
        description: FIELD_DESCRIPTIONS.confidentiality,
        value: confidentiality,
        placeholder: "Number of years",
      },
      {
        heading: "Governing Law",
        value: filled(data.governingLaw),
        placeholder: "State",
      },
      {
        heading: "Jurisdiction",
        value: filled(data.jurisdiction),
        placeholder: "City or county and state",
      },
      {
        heading: "MNDA Modifications",
        value: filled(data.modifications) ?? "None.",
        placeholder: "",
      },
    ],
    partyRows: [
      { label: "Signature", values: [null, null], signingOnly: true },
      { label: "Print Name", values: party((p) => p.name) },
      { label: "Title", values: party((p) => p.title) },
      { label: "Company", values: party((p) => p.company) },
      {
        label: "Notice Address",
        description: FIELD_DESCRIPTIONS.noticeAddress,
        values: party((p) => p.noticeAddress),
      },
      { label: "Date", values: [null, null], signingOnly: true },
    ],
  };
}

/** Labels of required inputs that are still missing or invalid. */
export function missingFields(data: NdaFormData): string[] {
  const missing: string[] = [];
  const require = (ok: boolean, label: string) => {
    if (!ok) missing.push(label);
  };

  require(!!data.purpose.trim(), "Purpose");
  require(!!formatDate(data.effectiveDate), "Effective date");
  if (data.mndaTermType === "expires") require(isValidYears(data.mndaTermYears), "MNDA term (years)");
  if (data.confidentialityType === "years")
    require(isValidYears(data.confidentialityYears), "Term of confidentiality (years)");
  require(!!data.governingLaw.trim(), "Governing law");
  require(!!data.jurisdiction.trim(), "Jurisdiction");
  for (const [key, label] of [
    ["party1", "Party 1"],
    ["party2", "Party 2"],
  ] as const) {
    require(!!data[key].name.trim(), `${label} name`);
    require(!!data[key].company.trim(), `${label} company`);
  }
  return missing;
}

/** A safe, descriptive filename for the downloaded PDF. */
export function pdfFileName(data: NdaFormData): string {
  const slug = (s: string) =>
    s
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const parties = [data.party1.company, data.party2.company].map(slug).filter(Boolean);
  return ["Mutual-NDA", ...parties].join("_") + ".pdf";
}
