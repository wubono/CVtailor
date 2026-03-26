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

export const BOLD_DEFAULT_COLOR = "#111827";

function ensureUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `https://${url}`;
}

function splitName(name: string): { firstName: string; lastName: string } {
  const lastSpace = name.lastIndexOf(" ");
  if (lastSpace === -1) return { firstName: "", lastName: name };
  return {
    firstName: name.slice(0, lastSpace),
    lastName: name.slice(lastSpace + 1),
  };
}

const base = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1a1a1a",
    backgroundColor: "#ffffff",
    // paddingTop applied to all pages → next pages get top padding automatically
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 0,
  },
  // Header — photo LEFT | name+position MIDDLE | contact RIGHT
  header: {
    paddingHorizontal: 40,
    paddingBottom: 24,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 2,
    flexShrink: 0,
    marginRight: 20,
  },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 2,
    backgroundColor: "#e5e7eb",
    flexShrink: 0,
    marginRight: 20,
  },
  headerLeft: {
    flex: 1,
  },
  firstName: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 4,
    textTransform: "uppercase",
    color: "#888",
    marginBottom: 2,
  },
  lastNameWrap: {
    position: "relative",
  },
  lastNameAccentBar: {
    position: "absolute",
    bottom: 6,
    left: 0,
    height: 14,
    width: 120,
    opacity: 0.15,
  },
  lastName: {
    fontSize: 42,
    fontFamily: "Helvetica-Bold",
    letterSpacing: -1,
    color: "#111",
    lineHeight: 1.05,
  },
  headerJobTitle: {
    fontSize: 9.5,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: "#666",
    marginTop: 6,
  },
  headerRight: {
    alignItems: "flex-end",
    marginLeft: 24,
    paddingTop: 6,
  },
  contactRight: {
    fontSize: 8,
    color: "#555",
    textAlign: "right",
    marginBottom: 2,
  },
  // NO divider rule below header
  // Summary
  summaryWrap: {
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  // Content
  content: {
    flexDirection: "row",
    paddingHorizontal: 40,
    gap: 32,
  },
  leftCol: {
    width: 150,
  },
  rightCol: {
    flex: 1,
  },
  // Section headers
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e0e0e0",
  },
  // Education — larger typography + spacing matching Experience
  eduRow: {
    marginBottom: 14,
  },
  eduInstitution: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    marginBottom: 3,
  },
  eduDegree: {
    fontSize: 9,
    color: "#555",
    lineHeight: 1.4,
  },
  eduDate: {
    fontSize: 8.5,
    color: "#888",
    marginTop: 3,
  },
  // Skills
  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 4,
  },
  skillTag: {
    fontSize: 8,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 4,
    marginRight: 5,
    marginBottom: 5,
    backgroundColor: "#EFF3F6",
    color: "#4A5568",
  },
  // Body text (interests, summary)
  bodyText: {
    fontSize: 8.5,
    color: "#444",
    lineHeight: 1.5,
  },
  // Certifications
  certRow: {
    marginBottom: 7,
  },
  certName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#111",
  },
  certMeta: {
    fontSize: 8,
    color: "#666",
  },
  // Experience
  expRow: {
    marginBottom: 14,
  },
  expTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 2,
  },
  expTitle: {
    fontSize: 10.5,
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
    color: "#777",
    marginBottom: 5,
  },
  bullet: {
    flexDirection: "row",
    marginBottom: 2.5,
    paddingLeft: 2,
  },
  bulletCircle: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 7,
    marginTop: 3,
    flexShrink: 0,
  },
  bulletText: {
    flex: 1,
    fontSize: 8.5,
    color: "#333",
    lineHeight: 1.45,
  },
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
  accentColor?: string;
}

export function BoldTemplate({ data, photoUrl, accentColor = BOLD_DEFAULT_COLOR }: Props) {
  const { contact, summary, experience, education, skills, certifications, interests } = data;

  const { firstName, lastName } = splitName(contact.name);
  const jobTitle = experience[0]?.title ?? null;

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ];

  // Contact items for right column
  const contactRightItems: React.ReactElement[] = [];
  if (contact.phone) {
    contactRightItems.push(<Text key="phone" style={base.contactRight}>{contact.phone}</Text>);
  }
  if (contact.email) {
    contactRightItems.push(
      <Link key="email" src={`mailto:${contact.email}`} style={{ textDecoration: "none" }}>
        <Text style={base.contactRight}>{contact.email}</Text>
      </Link>
    );
  }
  if (contact.website) {
    contactRightItems.push(
      <Link key="website" src={ensureUrl(contact.website)} style={{ textDecoration: "none" }}>
        <Text style={base.contactRight}>{contact.website}</Text>
      </Link>
    );
  }
  if (contact.linkedin) {
    contactRightItems.push(
      <Link key="linkedin" src={ensureUrl(contact.linkedin)} style={{ textDecoration: "none" }}>
        <Text style={base.contactRight}>{contact.linkedin}</Text>
      </Link>
    );
  }
  if (contact.github) {
    contactRightItems.push(
      <Link key="github" src={ensureUrl(contact.github)} style={{ textDecoration: "none" }}>
        <Text style={base.contactRight}>{contact.github}</Text>
      </Link>
    );
  }
  if (contact.location) {
    contactRightItems.push(<Text key="location" style={base.contactRight}>{contact.location}</Text>);
  }

  return (
    <Document>
      <Page size="A4" style={base.page}>
        {/* ── HEADER — [photo] [name+position] [contact right] ── */}
        <View style={base.header}>
          {/* Photo — left */}
          {photoUrl ? (
            <Image src={photoUrl} style={base.photo} />
          ) : (
            <View style={base.photoPlaceholder} />
          )}

          {/* Name + position — center */}
          <View style={base.headerLeft}>
            {firstName ? (
              <Text style={base.firstName}>{firstName}</Text>
            ) : null}
            <View style={base.lastNameWrap}>
              <View style={[base.lastNameAccentBar, { backgroundColor: accentColor }]} />
              <Text style={base.lastName}>{lastName}</Text>
            </View>
            {jobTitle && (
              <Text style={base.headerJobTitle}>{jobTitle}</Text>
            )}
          </View>

          {/* Contact details — right, no photo here */}
          <View style={base.headerRight}>
            {contactRightItems}
          </View>
        </View>

        {/* NO rule/divider below header */}

        {/* ── SUMMARY ── */}
        {summary && (
          <View style={base.summaryWrap}>
            <View style={base.sectionHeader}>
              <Text style={[base.sectionTitle, { color: accentColor }]}>Profile</Text>
              <View style={base.sectionLine} />
            </View>
            <Text style={base.bodyText}>{summary}</Text>
          </View>
        )}

        {/* ── CONTENT ── */}
        <View style={base.content}>
          {/* Left column */}
          <View style={base.leftCol}>
            {/* Education — larger typography matching Experience */}
            {education.length > 0 && (
              <View>
                <View style={[base.sectionHeader, { marginTop: summary ? 0 : 18 }]}>
                  <Text style={[base.sectionTitle, { color: accentColor }]}>Education</Text>
                  <View style={base.sectionLine} />
                </View>
                {education.map((edu) => (
                  <View key={edu.id} style={base.eduRow}>
                    <Text style={base.eduInstitution}>{edu.institution}</Text>
                    <Text style={base.eduDegree}>
                      {edu.degree}{edu.field ? ` in ${edu.field}` : ""}
                    </Text>
                    {edu.gpa ? <Text style={[base.eduDegree, { color: "#888" }]}>GPA {edu.gpa}</Text> : null}
                    <Text style={base.eduDate}>
                      {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Skills */}
            {allSkills.length > 0 && (
              <View>
                <View style={base.sectionHeader}>
                  <Text style={[base.sectionTitle, { color: accentColor }]}>Skills</Text>
                  <View style={base.sectionLine} />
                </View>
                <View style={base.skillsWrap}>
                  {allSkills.map((s, i) => (
                    <Text key={i} style={base.skillTag}>{s}</Text>
                  ))}
                </View>
              </View>
            )}

            {/* Interests */}
            {interests && (
              <View>
                <View style={base.sectionHeader}>
                  <Text style={[base.sectionTitle, { color: accentColor }]}>Interests</Text>
                  <View style={base.sectionLine} />
                </View>
                <Text style={base.bodyText}>{interests}</Text>
              </View>
            )}

            {/* Certifications */}
            {certifications && certifications.length > 0 && (
              <View>
                <View style={base.sectionHeader}>
                  <Text style={[base.sectionTitle, { color: accentColor }]}>Certifications</Text>
                  <View style={base.sectionLine} />
                </View>
                {certifications.map((cert) => (
                  <View key={cert.id} style={base.certRow}>
                    <Text style={base.certName}>{cert.name}</Text>
                    <Text style={base.certMeta}>{cert.issuer} · {cert.date}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Right column */}
          <View style={base.rightCol}>
            {/* Experience */}
            {experience.length > 0 && (
              <View>
                <View style={[base.sectionHeader, { marginTop: summary ? 0 : 18 }]}>
                  <Text style={[base.sectionTitle, { color: accentColor }]}>Experience</Text>
                  <View style={base.sectionLine} />
                </View>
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
                        <View style={[base.bulletCircle, { backgroundColor: accentColor }]} />
                        <Text style={base.bulletText}>{b}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}
