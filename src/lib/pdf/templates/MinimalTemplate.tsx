import React from "react";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import type { ParsedCV } from "@/types";
import { formatDate } from "@/lib/utils";

const styles = StyleSheet.create({
  page: {
    paddingTop: 44,
    paddingBottom: 44,
    paddingHorizontal: 52,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#111",
  },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  contact: {
    fontSize: 9,
    color: "#666",
    marginBottom: 20,
  },
  divider: { borderBottomWidth: 0.5, borderBottomColor: "#ccc", marginBottom: 12, marginTop: 14 },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: "#888",
    marginBottom: 10,
  },
  expRow: { marginBottom: 12 },
  expHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 1 },
  expTitle: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  expMeta: { fontSize: 9, color: "#666", marginBottom: 4 },
  expDate: { fontSize: 9, color: "#999" },
  bullet: { flexDirection: "row", marginBottom: 2.5, paddingLeft: 10 },
  bulletDot: { marginRight: 5, color: "#999", fontSize: 10 },
  bulletText: { flex: 1, fontSize: 9.5, color: "#333", lineHeight: 1.45 },
  summary: { fontSize: 10, color: "#333", lineHeight: 1.6, marginBottom: 4 },
  skillsLine: { fontSize: 9.5, color: "#444", lineHeight: 1.6 },
});

interface Props { data: ParsedCV; photoUrl?: string }

export function MinimalTemplate({ data, photoUrl }: Props) {
  const { contact, summary, experience, education, skills, certifications } = data;
  const contactLine = [
    contact.email,
    contact.phone,
    contact.location,
    contact.linkedin,
  ].filter(Boolean).join("  ·  ");

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{contact.name}</Text>
            <Text style={styles.contact}>{contactLine}</Text>
          </View>
          {photoUrl && (
            <Image src={photoUrl} style={{ width: 56, height: 56, borderRadius: 28, marginLeft: 16 }} />
          )}
        </View>

        {summary && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Profile</Text>
            <Text style={styles.summary}>{summary}</Text>
          </>
        )}

        {experience.length > 0 && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Experience</Text>
            {experience.map((exp) => (
              <View key={exp.id} style={styles.expRow}>
                <View style={styles.expHeader}>
                  <Text style={styles.expTitle}>{exp.title}</Text>
                  <Text style={styles.expDate}>
                    {formatDate(exp.startDate)} – {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                  </Text>
                </View>
                <Text style={styles.expMeta}>
                  {exp.company}{exp.location ? `, ${exp.location}` : ""}
                </Text>
                {exp.bullets.map((b, i) => (
                  <View key={i} style={styles.bullet}>
                    <Text style={styles.bulletDot}>–</Text>
                    <Text style={styles.bulletText}>{b}</Text>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}

        {education.length > 0 && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Education</Text>
            {education.map((edu) => (
              <View key={edu.id} style={styles.expRow}>
                <View style={styles.expHeader}>
                  <Text style={styles.expTitle}>{edu.degree}{edu.field ? ` — ${edu.field}` : ""}</Text>
                  <Text style={styles.expDate}>
                    {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                  </Text>
                </View>
                <Text style={styles.expMeta}>{edu.institution}</Text>
              </View>
            ))}
          </>
        )}

        {skills.technical.length > 0 && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Skills</Text>
            <Text style={styles.skillsLine}>
              {skills.technical.join("  ·  ")}
            </Text>
            {skills.soft && skills.soft.length > 0 && (
              <Text style={[styles.skillsLine, { marginTop: 4 }]}>
                {skills.soft.join("  ·  ")}
              </Text>
            )}
          </>
        )}

        {certifications && certifications.length > 0 && (
          <>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Certifications</Text>
            {certifications.map((c) => (
              <View key={c.id} style={[styles.expHeader, { marginBottom: 6 }]}>
                <Text style={styles.expTitle}>{c.name} — {c.issuer}</Text>
                <Text style={styles.expDate}>{c.date}</Text>
              </View>
            ))}
          </>
        )}
      </Page>
    </Document>
  );
}
