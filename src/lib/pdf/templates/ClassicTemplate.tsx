import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Link,
  Image,
} from "@react-pdf/renderer";
import type { ParsedCV } from "@/types";
import { formatDate } from "@/lib/utils";

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 48,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
  },
  name: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  contact: {
    fontSize: 9,
    color: "#555",
    marginBottom: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    color: "#00A06C",
    marginTop: 14,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#D1FAE5",
    paddingBottom: 3,
  },
  expRow: { marginBottom: 10 },
  expHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  expTitle: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  expCompany: { fontSize: 9.5, color: "#444", marginBottom: 3 },
  expDate: { fontSize: 9, color: "#777" },
  bullet: { flexDirection: "row", marginBottom: 2, paddingLeft: 8 },
  bulletDot: { marginRight: 4, color: "#00A06C" },
  bulletText: { flex: 1, fontSize: 9.5, color: "#333" },
  summary: { fontSize: 10, color: "#333", lineHeight: 1.5, marginBottom: 4 },
  skillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 4 },
  skill: {
    fontSize: 9,
    backgroundColor: "#F0FDF4",
    color: "#065F46",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
}

export function ClassicTemplate({ data, photoUrl }: Props) {
  const { contact, summary, experience, education, skills, certifications } = data;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{contact.name}</Text>
          </View>
          {photoUrl && (
            <Image src={photoUrl} style={{ width: 58, height: 58, borderRadius: 29 }} />
          )}
        </View>
        <View style={styles.contact}>
          {contact.email && <Text>{contact.email}</Text>}
          {contact.phone && <Text>· {contact.phone}</Text>}
          {contact.location && <Text>· {contact.location}</Text>}
          {contact.linkedin && <Text>· {contact.linkedin}</Text>}
        </View>

        {/* Summary */}
        {summary && (
          <>
            <Text style={styles.sectionTitle}>Professional Summary</Text>
            <Text style={styles.summary}>{summary}</Text>
          </>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Work Experience</Text>
            {experience.map((exp) => (
              <View key={exp.id} style={styles.expRow}>
                <View style={styles.expHeader}>
                  <Text style={styles.expTitle}>{exp.title}</Text>
                  <Text style={styles.expDate}>
                    {formatDate(exp.startDate)} – {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                  </Text>
                </View>
                <Text style={styles.expCompany}>
                  {exp.company}{exp.location ? ` · ${exp.location}` : ""}
                </Text>
                {exp.bullets.map((b, i) => (
                  <View key={i} style={styles.bullet}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{b}</Text>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}

        {/* Education */}
        {education.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Education</Text>
            {education.map((edu) => (
              <View key={edu.id} style={styles.expRow}>
                <View style={styles.expHeader}>
                  <Text style={styles.expTitle}>{edu.degree}{edu.field ? ` in ${edu.field}` : ""}</Text>
                  <Text style={styles.expDate}>
                    {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                  </Text>
                </View>
                <Text style={styles.expCompany}>{edu.institution}</Text>
              </View>
            ))}
          </>
        )}

        {/* Skills */}
        {skills.technical.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Skills</Text>
            <View style={styles.skillsRow}>
              {skills.technical.map((s, i) => (
                <Text key={i} style={styles.skill}>{s}</Text>
              ))}
            </View>
            {skills.soft && skills.soft.length > 0 && (
              <View style={styles.skillsRow}>
                {skills.soft.map((s, i) => (
                  <Text key={i} style={styles.skill}>{s}</Text>
                ))}
              </View>
            )}
          </>
        )}

        {/* Certifications */}
        {certifications && certifications.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Certifications</Text>
            {certifications.map((cert) => (
              <View key={cert.id} style={styles.expRow}>
                <View style={styles.expHeader}>
                  <Text style={styles.expTitle}>{cert.name}</Text>
                  <Text style={styles.expDate}>{cert.date}</Text>
                </View>
                <Text style={styles.expCompany}>{cert.issuer}</Text>
              </View>
            ))}
          </>
        )}
      </Page>
    </Document>
  );
}
