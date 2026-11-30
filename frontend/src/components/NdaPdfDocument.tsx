import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { SIGNING_STATEMENT, type CoverPage } from "@/lib/nda/coverPage";
import type { NdaTemplate, Segment } from "@/lib/nda/types";

// PDF rendering of the same model NdaPreview shows on screen. Loaded lazily
// (see DownloadButton) so @react-pdf/renderer is only fetched on download.

// Legal text should wrap on whole words, never hyphenate mid-word.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: { paddingVertical: 56, paddingHorizontal: 60, fontFamily: "Times-Roman", fontSize: 10.5, lineHeight: 1.45 },
  title: { fontFamily: "Times-Bold", fontSize: 18, textAlign: "center", marginBottom: 14 },
  heading: { fontFamily: "Times-Bold", fontSize: 11.5, marginTop: 10 },
  description: { fontFamily: "Helvetica", fontSize: 8, color: "#64748b" },
  muted: { fontSize: 9.5, color: "#334155" },
  paragraph: { marginTop: 8 },
  bold: { fontFamily: "Times-Bold" },
  term: { textDecoration: "underline" },
  link: { color: "#4338ca" },
  table: { marginTop: 12, borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#94a3b8" },
  row: { flexDirection: "row" },
  cell: { flex: 2, padding: 5, borderRightWidth: 1, borderBottomWidth: 1, borderColor: "#94a3b8", minHeight: 22 },
  labelCell: { flex: 1.3 },
  signingCell: { minHeight: 32 },
  footer: { marginTop: 14, fontSize: 8, color: "#64748b" },
});

function PdfSegments({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((s, i) => {
        switch (s.type) {
          case "bold":
            return <Text key={i} style={styles.bold}>{s.text}</Text>;
          case "term":
            return <Text key={i} style={styles.term}>{s.text}</Text>;
          case "link":
            return <Link key={i} src={s.href} style={styles.link}>{s.text}</Link>;
          default:
            return <Text key={i}>{s.text}</Text>;
        }
      })}
    </>
  );
}

export function NdaPdfDocument({ coverPage, template }: { coverPage: CoverPage; template: NdaTemplate }) {
  const { coverPageText, terms } = template;
  return (
    <Document title="Mutual Non-Disclosure Agreement" creator="Prelegal">
      <Page size="LETTER" style={styles.page}>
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
