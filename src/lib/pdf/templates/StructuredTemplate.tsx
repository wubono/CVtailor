import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Link,
} from "@react-pdf/renderer";
import type { ParsedCV } from "@/types";
import { formatDate } from "@/lib/utils";

export const STRUCTURED_DEFAULT_COLOR = "#D97706";

function ensureUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `https://${url}`;
}

const base = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1a1a1a",
    backgroundColor: "#ffffff",
    padding: 40,
  },
  // Header — photo LEFT, then name + position
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 0,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: 4,
    flexShrink: 0,
    marginRight: 16,
  },
  photoPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 4,
    backgroundColor: "#fde68a",
    flexShrink: 0,
    marginRight: 16,
  },
  headerLeft: {
    flex: 1,
  },
  headerName: {
    fontSize: 28,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    lineHeight: 1.1,
    marginBottom: 2,
  },
  headerJobTitle: {
    fontSize: 10,
    color: "#555",
    marginBottom: 6,
  },
  headerRule: {
    height: 2,
    marginBottom: 10,
    marginTop: 4,
  },
  contactInfoRow: {
    flexDirection: "row",
    gap: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    borderBottomStyle: "solid",
    marginBottom: 20,
  },
  contactStack: {
    flexDirection: "column",
  },
  contactLabel: {
    fontSize: 7.5,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: "#aaa",
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#333",
  },
  // Two-column rows
  contentRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  leftLabel: {
    width: 110,
    paddingRight: 16,
  },
  leftLabelText: {
    fontSize: 9,
    color: "#888",
    textAlign: "right",
  },
  rightContent: {
    flex: 1,
    paddingLeft: 16,
    borderLeftWidth: 1,
    borderLeftColor: "#eee",
    borderLeftStyle: "solid",
  },
  accentBar: {
    width: 24,
    height: 2,
    marginBottom: 8,
  },
  // Summary
  summaryText: {
    fontSize: 8.5,
    color: "#444",
    lineHeight: 1.6,
  },
  // Experience
  expRow: {
    marginBottom: 11,
  },
  expTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 2,
  },
  expTitle: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    flex: 1,
  },
  expDate: {
    fontSize: 8,
    color: "#888",
  },
  expCompany: {
    fontSize: 9,
    color: "#555",
    marginBottom: 4,
  },
  bullet: {
    flexDirection: "row",
    marginBottom: 2.5,
    paddingLeft: 2,
  },
  bulletDot: {
    marginRight: 5,
    fontSize: 9,
    lineHeight: 1.45,
  },
  bulletText: {
    flex: 1,
    fontSize: 8.5,
    color: "#333",
    lineHeight: 1.45,
  },
  // Education — same weight as experience
  eduRow: {
    marginBottom: 11,
  },
  eduInstitution: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    marginBottom: 2,
  },
  eduDegree: {
    fontSize: 9,
    color: "#555",
    marginTop: 1,
  },
  eduDate: {
    fontSize: 8,
    color: "#888",
    marginTop: 2,
  },
  // Skills tags
  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  skillTag: {
    fontSize: 8,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 3,
    marginBottom: 4,
    backgroundColor: "#EFF3F6",
    color: "#4A5568",
  },
  // Interests
  interestsText: {
    fontSize: 8.5,
    color: "#444",
    lineHeight: 1.5,
  },
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
  accentColor?: string;
}

export function StructuredTemplate({ data, photoUrl, accentColor = STRUCTURED_DEFAULT_COLOR }: Props) {
  const { contact, summary, experience, education, skills, interests } = data;

  const jobTitle = experience[0]?.title ?? null;

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ];

  const contactFields = [
    { label: "Phone", value: contact.phone, key: "phone" },
    { label: "Email", value: contact.email, key: "email" },
    { label: "Website", value: contact.website, key: "website" },
    { label: "Location", value: contact.location, key: "location" },
  ].filter((f) => f.value) as { label: string; value: string; key: string }[];

  return (
    <Document>
      <Page size="A4" style={base.page}>
        {/* ── HEADER — photo left, then name + position ── */}
        <View style={base.header}>
          {photoUrl ? (
            <Image src={photoUrl} style={base.photo} />
          ) : (
            <View style={base.photoPlaceholder} />
          )}
          <View style={base.headerLeft}>
            <Text style={base.headerName}>{contact.name}</Text>
            {jobTitle && <Text style={base.headerJobTitle}>{jobTitle}</Text>}
          </View>
        </View>

        <View style={[base.headerRule, { backgroundColor: accentColor }]} />

        {/* Contact row */}
        {contactFields.length > 0 && (
          <View style={base.contactInfoRow}>
            {contactFields.map((f) => (
              <View key={f.key} style={base.contactStack}>
                <Text style={base.contactLabel}>{f.label}</Text>
                {f.key === "email" ? (
                  <Link src={`mailto:${f.value}`} style={{ textDecoration: "none" }}>
                    <Text style={base.contactValue}>{f.value}</Text>
                  </Link>
                ) : f.key === "website" ? (
                  <Link src={ensureUrl(f.value)} style={{ textDecoration: "none" }}>
                    <Text style={base.contactValue}>{f.value}</Text>
                  </Link>
                ) : (
                  <Text style={base.contactValue}>{f.value}</Text>
                )}
              </View>
            ))}
            {contact.linkedin && (
              <View style={base.contactStack}>
                <Text style={base.contactLabel}>LinkedIn</Text>
                <Link src={ensureUrl(contact.linkedin)} style={{ textDecoration: "none" }}>
                  <Text style={base.contactValue}>{contact.linkedin}</Text>
                </Link>
              </View>
            )}
            {contact.github && (
              <View style={base.contactStack}>
                <Text style={base.contactLabel}>GitHub</Text>
                <Link src={ensureUrl(contact.github)} style={{ textDecoration: "none" }}>
                  <Text style={base.contactValue}>{contact.github}</Text>
                </Link>
              </View>
            )}
          </View>
        )}

        {/* ── PROFILE / SUMMARY ── */}
        {summary && (
          <View style={base.contentRow}>
            <View style={base.leftLabel}>
              <Text style={base.leftLabelText}>Profile</Text>
            </View>
            <View style={base.rightContent}>
              <View style={[base.accentBar, { backgroundColor: accentColor }]} />
              <Text style={base.summaryText}>{summary}</Text>
            </View>
          </View>
        )}

        {/* ── WORK EXPERIENCE ── */}
        {experience.length > 0 && (
          <View style={base.contentRow}>
            <View style={base.leftLabel}>
              <Text style={base.leftLabelText}>{"Work\nExperience"}</Text>
            </View>
            <View style={base.rightContent}>
              <View style={[base.accentBar, { backgroundColor: accentColor }]} />
              {experience.map((exp) => (
                <View key={exp.id} style={base.expRow} wrap={false}>
                  <View style={base.expTitleRow}>
                    <Text style={base.expTitle}>{exp.title}</Text>
                    <Text style={base.expDate}>
                      {formatDate(exp.startDate)} – {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                    </Text>
                  </View>
                  <Text style={base.expCompany}>{exp.company}</Text>
                  {exp.bullets.map((b, i) => (
                    <View key={i} style={base.bullet}>
                      <Text style={[base.bulletDot, { color: accentColor }]}>•</Text>
                      <Text style={base.bulletText}>{b}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── EDUCATION ── */}
        {education.length > 0 && (
          <View style={base.contentRow}>
            <View style={base.leftLabel}>
              <Text style={base.leftLabelText}>Education</Text>
            </View>
            <View style={base.rightContent}>
              <View style={[base.accentBar, { backgroundColor: accentColor }]} />
              {education.map((edu) => (
                <View key={edu.id} style={base.eduRow}>
                  <Text style={base.eduInstitution}>{edu.institution}</Text>
                  <Text style={base.eduDegree}>
                    {edu.degree}{edu.field ? ` in ${edu.field}` : ""}
                    {edu.gpa ? ` · GPA ${edu.gpa}` : ""}
                  </Text>
                  <Text style={base.eduDate}>
                    {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── SKILLS ── */}
        {allSkills.length > 0 && (
          <View style={base.contentRow}>
            <View style={base.leftLabel}>
              <Text style={base.leftLabelText}>Skills</Text>
            </View>
            <View style={base.rightContent}>
              <View style={[base.accentBar, { backgroundColor: accentColor }]} />
              <View style={base.skillsWrap}>
                {allSkills.map((s, i) => (
                  <Text key={i} style={base.skillTag}>{s}</Text>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ── INTERESTS ── */}
        {interests && (
          <View style={base.contentRow}>
            <View style={base.leftLabel}>
              <Text style={base.leftLabelText}>Interests</Text>
            </View>
            <View style={base.rightContent}>
              <View style={[base.accentBar, { backgroundColor: accentColor }]} />
              <Text style={base.interestsText}>{interests}</Text>
            </View>
          </View>
        )}
      </Page>
    </Document>
  );
}
