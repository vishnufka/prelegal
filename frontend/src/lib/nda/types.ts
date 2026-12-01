/** Details for one signing party, as shown in the cover page signature table. */
export interface Party {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
}

/** Everything the user enters to complete the Mutual NDA cover page. */
export interface NdaFormData {
  purpose: string;
  /** ISO date (YYYY-MM-DD). */
  effectiveDate: string;
  mndaTermType: "expires" | "untilTerminated";
  mndaTermYears: number;
  confidentialityType: "years" | "perpetuity";
  confidentialityYears: number;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: Party;
  party2: Party;
}

/** An inline run of text within a standard-terms paragraph. */
export type Segment =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  /** A term defined on the cover page (e.g. "Purpose"), linked in the original template. */
  | { type: "term"; text: string }
  | { type: "link"; text: string; href: string };

export interface StandardTermsSection {
  number: number;
  title: string;
  body: Segment[];
}

export interface StandardTerms {
  heading: string;
  sections: StandardTermsSection[];
  attribution: Segment[];
}

/** Fixed wording from the cover page template (everything except fill-ins). */
export interface CoverPageText {
  intro: Segment[];
  attribution: Segment[];
}

/** Everything read from the templates/ dataset that the NDA renders. */
export interface NdaTemplate {
  coverPageText: CoverPageText;
  terms: StandardTerms;
}
