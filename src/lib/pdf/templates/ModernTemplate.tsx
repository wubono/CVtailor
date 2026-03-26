import React from "react";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import type { ParsedCV } from "@/types";
import { formatDate } from "@/lib/utils";

const ACCENT = "#0F4C81";
const SIDEBAR_BG = "#0F4C81";

const styles = StyleSheet.create({
  page: {
    flexDirection: "row",
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
  },
  sidebar: {
    width: "30%",
    backgroundColor: SIDEBAR_BG,
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 18,
    color: "white",
  },
  main: {
    width: "70%",
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  name: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "white",
    marginBottom: 4,
    lineHeight: 1.3,
  },
  contactItem: { fontSize: 8, color: "#B8D4F0", marginBottom: 3 },
  sidebarSection: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#90C4F0",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: "#1E6BB0",
  },
  skill: {
    fontSize: 8.5,
    color: "#D4E9F8",
    marginBottom: 4,
  },
  mainSection: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: ACCENT,
    marginTop: 14,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#DBEAFE",
    paddingBottom: 3,
  },
  expRow: { marginBottom: 10 },
  expHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 1 },
  expTitle: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  expCompany: { fontSize: 9, color: "#555", marginBottom: 3 },
  expDate: { fontSize: 8.5, color: "#888" },
  bullet: { flexDirection: "row", marginBottom: 2, paddingLeft: 6 },
  bulletDot: { marginRight: 4, color: ACCENT },
  bulletText: { flex: 1, fontSize: 9.5, color: "#333" },
  summary: { fontSize: 10, color: "#333", lineHeight: 1.5 },
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
}

export function ModernTemplate({ data, photoUrl }: Props) {
  const { contact, summary, experience, education, skills, certifications } = data;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Sidebar */}
        <View style={styles.sidebar}>
          {photoUrl && (
            <View style={{ alignItems: "center", marginBottom: 14 }}>
              <Image src={photoUrl} style={{ width: 72, height: 72, borderRadius: 36 }} />
            </View>
          )}
          <Text style={styles.name}>{contact.name}</Text>
          {contact.email && <Text style={styles.contactItem}>{contact.email}</Text>}
          {contact.phone && <Text style={styles.contactItem}>{contact.phone}</Text>}
          {contact.location && <Text style={styles.contactItem}>{contact.location}</Text>}
          {contact.linkedin && <Text style={styles.contactItem}>{contact.linkedin}</Text>}

          {skills.technical.length > 0 && (
            <>
              <Text style={styles.sidebarSection}>Technical Skills</Text>
              {skills.technical.map((s, i) => (
                <Text key={i} style={styles.skill}>· {s}</Text>
              ))}
            </>
          )}

          {skills.soft && skills.soft.length > 0 && (
            <>
              <Text style={styles.sidebarSection}>Soft Skills</Text>
              {skills.soft.map((s, i) => (
                <Text key={i} style={styles.skill}>· {s}</Text>
              ))}
            </>
          )}

          {education.length > 0 && (
            <>
              <Text style={styles.sidebarSection}>Education</Text>
              {education.map((edu) => (
                <View key={edu.id} style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "white" }}>
                    {edu.degree}
                  </Text>
                  {edu.field && <Text style={{ fontSize: 8, color: "#B8D4F0" }}>{edu.field}</Text>}
                  <Text style={{ fontSize: 8, color: "#90C4F0" }}>{edu.institution}</Text>
                  <Text style={{ fontSize: 7.5, color: "#7BAED6" }}>
                    {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                  </Text>
                </View>
              ))}
            </>
          )}

          {certifications && certifications.length > 0 && (
            <>
              <Text style={styles.sidebarSection}>Certifications</Text>
              {certifications.map((c) => (
                <View key={c.id} style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 8.5, color: "white" }}>{c.name}</Text>
                  <Text style={{ fontSize: 8, color: "#90C4F0" }}>{c.issuer} · {c.date}</Text>
                </View>
              ))}
            </>
          )}
        </View>

        {/* Main content */}
        <View style={styles.main}>
          {summary && (
            <>
              <Text style={styles.mainSection}>Summary</Text>
              <Text style={styles.summary}>{summary}</Text>
            </>
          )}

          {experience.length > 0 && (
            <>
              <Text style={styles.mainSection}>Experience</Text>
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
                      <Text style={styles.bulletDot}>▸</Text>
                      <Text style={styles.bulletText}>{b}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </>
          )}
        </View>
      </Page>
    </Document>
  );
}
