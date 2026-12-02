import { Document, Page, Text, View } from "@react-pdf/renderer";
import { SIGNING_STATEMENT, type CoverPage } from "@/lib/nda/coverPage";
import type { NdaTemplate } from "@/lib/nda/types";
import { PdfDisclaimer, PdfSegments, styles } from "./pdf";

// PDF rendering of the same model NdaPreview shows on screen. Loaded lazily
// (see DownloadButton) so @react-pdf/renderer is only fetched on download.
export function NdaPdfDocument({ coverPage, template }: { coverPage: CoverPage; template: NdaTemplate }) {
  const { coverPageText, terms } = template;
  return (
    <Document title="Mutual Non-Disclosure Agreement" creator="Prelegal">
      <Page size="LETTER" style={styles.page}>
        <PdfDisclaimer />
        <Text style={styles.title}>Mutual Non-Disclosure Agreement</Text>
        <Text style={styles.muted}>
          <PdfSegments segments={coverPageText.intro} />
        </Text>

        {coverPage.fields.map((field) => (
          <View key={field.heading} wrap={false}>
            <Text style={styles.heading}>
              {field.heading}
              {field.description ? <Text style={styles.description}>{`   ${field.description}`}</Text> : null}
            </Text>
            <Text>{field.value ?? `[${field.placeholder}]`}</Text>
          </View>
        ))}

        <Text style={styles.paragraph}>{SIGNING_STATEMENT}</Text>

        <View style={styles.table} wrap={false}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.labelCell]} />
            <Text style={[styles.cell, styles.bold]}>PARTY 1</Text>
            <Text style={[styles.cell, styles.bold]}>PARTY 2</Text>
          </View>
          {coverPage.partyRows.map((row) => (
            <View key={row.label} style={styles.row}>
              <View style={[styles.cell, styles.labelCell]}>
                <Text style={styles.bold}>{row.label}</Text>
                {row.description ? <Text style={styles.description}>{row.description}</Text> : null}
              </View>
              {row.values.map((value, i) => (
                <Text key={i} style={row.signingOnly ? [styles.cell, styles.signingCell] : styles.cell}>
                  {row.signingOnly ? "" : (value ?? "")}
                </Text>
              ))}
            </View>
          ))}
        </View>
        <Text style={styles.footer}>
          <PdfSegments segments={coverPageText.attribution} />
        </Text>
      </Page>

      <Page size="LETTER" style={styles.page}>
        <PdfDisclaimer />
        <Text style={styles.title}>{terms.heading}</Text>
        {terms.sections.map((section) => (
          <Text key={section.number} style={styles.paragraph}>
            {`${section.number}. `}
            <Text style={styles.bold}>{section.title}</Text>
            {". "}
            <PdfSegments segments={section.body} />
          </Text>
        ))}
        <Text style={styles.footer}>
          <PdfSegments segments={terms.attribution} />
        </Text>
      </Page>
    </Document>
  );
}
