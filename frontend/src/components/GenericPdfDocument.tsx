import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { Clause, DocumentDetail, DocumentFields, ParsedTerms } from "@/lib/documents/types";
import { PARTY_ROWS } from "./GenericPreview";
import { PdfDisclaimer, PdfSegments, styles } from "./pdf";

// PDF rendering of what GenericPreview shows on screen. Loaded lazily on download.

function PdfClauses({ clauses, depth = 0 }: { clauses: Clause[]; depth?: number }) {
  return (
    <>
      {clauses.map((clause) => (
        <View key={clause.label} style={{ marginLeft: depth ? 16 : 0 }}>
          <Text style={styles.paragraph}>
            {`${clause.label} `}
            {clause.heading ? <Text style={styles.bold}>{`${clause.heading} `}</Text> : null}
            <PdfSegments segments={clause.body} />
          </Text>
          <PdfClauses clauses={clause.children} depth={depth + 1} />
        </View>
      ))}
    </>
  );
}

export function GenericPdfDocument({ doc, terms, fields }: { doc: DocumentDetail; terms: ParsedTerms; fields: DocumentFields }) {
  return (
    <Document title={doc.name} creator="Prelegal">
      <Page size="LETTER" style={styles.page}>
        <PdfDisclaimer />
        <Text style={styles.title}>{doc.name}</Text>
        <Text style={styles.heading}>KEY TERMS</Text>
        {doc.terms.map((term) => (
          <View key={term} wrap={false}>
            <Text style={styles.heading}>{term}</Text>
            <Text>{fields.terms[term]?.trim() || `[${term}]`}</Text>
          </View>
        ))}

        <View style={styles.table} wrap={false}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.labelCell]} />
            {doc.parties.map((role) => (
              <Text key={role} style={[styles.cell, styles.bold]}>
                {role.toUpperCase()}
              </Text>
            ))}
          </View>
          {PARTY_ROWS.map(([label, pick]) => (
            <View key={label} style={styles.row}>
              <Text style={[styles.cell, styles.labelCell, styles.bold]}>{label}</Text>
              {doc.parties.map((role) => (
                <Text key={role} style={pick ? styles.cell : [styles.cell, styles.signingCell]}>
                  {pick ? pick(fields.parties[role]) : ""}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </Page>

      <Page size="LETTER" style={styles.page}>
        <PdfDisclaimer />
        <Text style={styles.title}>{terms.title}</Text>
        <PdfClauses clauses={terms.clauses} />
      </Page>
    </Document>
  );
}
