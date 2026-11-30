import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseCoverPageText, parseStandardTerms } from "./standardTerms";
import type { NdaTemplate } from "./types";

// Server-only: reads the templates from the repo's shared templates/ dataset
// (one level above the Next.js app) so the legal text has a single source.
const TEMPLATES_DIR = path.join(process.cwd(), "..", "templates");

const read = (file: string) => readFile(path.join(TEMPLATES_DIR, file), "utf8");

export async function loadTemplate(): Promise<NdaTemplate> {
  const [coverPage, terms] = await Promise.all([
    read("Mutual-NDA-coverpage.md"),
    read("Mutual-NDA.md"),
  ]);
  return { coverPageText: parseCoverPageText(coverPage), terms: parseStandardTerms(terms) };
}
