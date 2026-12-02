import { Font, Link, StyleSheet, Text } from "@react-pdf/renderer";
import { DISCLAIMER } from "@/lib/disclaimer";
import type { Segment } from "@/lib/nda/types";

// Shared styles and text rendering for the PDF documents.

// Legal text should wrap on whole words, never hyphenate mid-word.
Font.registerHyphenationCallback((word) => [word]);

export const styles = StyleSheet.create({
  page: { paddingTop: 56, paddingBottom: 72, paddingHorizontal: 60, fontFamily: "Times-Roman", fontSize: 10.5, lineHeight: 1.45 },
  title: { fontFamily: "Times-Bold", fontSize: 18, textAlign: "center", marginBottom: 14 },
  heading: { fontFamily: "Times-Bold", fontSize: 11.5, marginTop: 10 },
  description: { fontFamily: "Helvetica", fontSize: 8, color: "#64748b" },
  muted: { fontSize: 9.5, color: "#334155" },
  paragraph: { marginTop: 8 },
  bold: { fontFamily: "Times-Bold" },
  term: { textDecoration: "underline" },
  link: { color: "#209dd7" },
  table: { marginTop: 12, borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#94a3b8" },
  row: { flexDirection: "row" },
  cell: { flex: 2, padding: 5, borderRightWidth: 1, borderBottomWidth: 1, borderColor: "#94a3b8", minHeight: 22 },
  labelCell: { flex: 1.3 },
  signingCell: { minHeight: 32 },
  footer: { marginTop: 14, fontSize: 8, color: "#64748b" },
  disclaimer: {
    position: "absolute",
    bottom: 28,
    left: 60,
    right: 60,
    fontFamily: "Helvetica",
    fontSize: 7,
    color: "#64748b",
    textAlign: "center",
  },
});

/** The draft disclaimer, repeated at the foot of every page. */
export function PdfDisclaimer() {
  return (
    <Text fixed style={styles.disclaimer}>
      {DISCLAIMER}
    </Text>
  );
}

export function PdfSegments({ segments }: { segments: Segment[] }) {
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
