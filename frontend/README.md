# Prelegal – Mutual NDA Creator

A Next.js prototype that turns a short form into a completed Mutual Non-Disclosure Agreement based on the [Common Paper Mutual NDA v1.0](https://commonpaper.com/standards/mutual-nda/1.0) (CC BY 4.0).

- Fill in the key terms (purpose, dates, terms, governing law, parties).
- The agreement preview updates live as you type; missing values show as highlighted placeholders.
- Download the completed agreement as a PDF once all required fields are filled.

## Getting started

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```

Other scripts: `npm test` (Vitest), `npm run lint`, `npm run build`.

## How it works

- **Template source:** `src/app/page.tsx` (a server component) reads `../templates/Mutual-NDA.md` from the repo's shared templates dataset at build time, and `src/lib/nda/standardTerms.ts` parses it into sections. The legal text is never duplicated in code.
- **Cover page:** `src/lib/nda/coverPage.ts` turns form data into a render-agnostic cover page model, following `templates/Mutual-NDA-coverpage.md`.
- **Rendering:** the same model drives both the HTML preview (`NdaPreview`) and the PDF (`NdaPdfDocument`, built with `@react-pdf/renderer`). The PDF library is loaded only when Download is pressed.
