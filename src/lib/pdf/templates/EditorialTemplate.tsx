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

export const EDITORIAL_DEFAULT_COLOR = "#7C3AED";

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
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 40,
    paddingTop: 36,
    paddingBottom: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  headerLeft: {
    flex: 1,
    paddingRight: 20,
  },
  headerJobTitle: {
    fontSize: 38,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    color: "#111",
    lineHeight: 1.05,
    marginBottom: 10,
  },
  headerName: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 4,
    textTransform: "uppercase",
    // color set to accentColor inline
    marginBottom: 8,
  },
  // Contact details — each item on its own full-width line
  contactCol: {
    flexDirection: "column",
    marginTop: 2,
  },
  contactItem: {
    fontSize: 8,
    color: "#555",
    marginBottom: 3,
  },
  photo: {
    width: 90,
    height: 90,
    borderRadius: 4,
    flexShrink: 0,
  },
  photoPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 4,
    backgroundColor: "#e8e4f8",
    flexShrink: 0,
  },
  summaryText: {
    fontSize: 9,
    color: "#555",
    lineHeight: 1.6,
    marginTop: 14,
    // NO divider rule after summary
  },
  // Content
  content: {
    flexDirection: "row",
    paddingHorizontal: 40,
    paddingTop: 24,
    gap: 32,
  },
  leftCol: {
    width: 160,
  },
  rightCol: {
    flex: 1,
  },
  // Section labels
  sectionLabel: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 12,
    marginTop: 20,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
  },
  // Education — same weight as Experience
  eduRow: {
    marginBottom: 14,
  },
  eduInstitution: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    marginBottom: 2,
  },
  eduDegree: {
    fontSize: 9,
    color: "#555",
    lineHeight: 1.4,
    marginBottom: 2,
  },
  eduDate: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#888",
    marginTop: 2,
  },
  // Skill tags
  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  skillTag: {
    fontSize: 8,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 4,
    backgroundColor: "#EFF3F6",
    color: "#4A5568",
    marginBottom: 4,
  },
  // Interests
  interestsText: {
    fontSize: 8.5,
    color: "#444",
    lineHeight: 1.5,
  },
  // Experience
  expRow: {
    marginBottom: 14,
  },
  expDate: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  expTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    marginBottom: 2,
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
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
  accentColor?: string;
}

export function EditorialTemplate({ data, photoUrl, accentColor = EDITORIAL_DEFAULT_COLOR }: Props) {
  const { contact, summary, experience, education, skills, interests } = data;

  const jobTitle = experience[0]?.title ?? "Professional";

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ];

  // Build contact items as separate lines (full width)
  const contactItems: React.ReactElement[] = [];
  if (contact.phone) {
    contactItems.push(<Text key="phone" style={base.contactItem}>{contact.phone}</Text>);
  }
  if (contact.email) {
    contactItems.push(
      <Link key="email" src={`mailto:${contact.email}`} style={{ textDecoration: "none" }}>
        <Text style={base.contactItem}>{contact.email}</Text>
      </Link>
    );
  }
  if (contact.location) {
    contactItems.push(<Text key="location" style={base.contactItem}>{contact.location}</Text>);
  }
  if (contact.website) {
    contactItems.push(
      <Link key="website" src={ensureUrl(contact.website)} style={{ textDecoration: "none" }}>
        <Text style={base.contactItem}>{contact.website}</Text>
      </Link>
    );
  }
  if (contact.linkedin) {
    contactItems.push(
      <Link key="linkedin" src={ensureUrl(contact.linkedin)} style={{ textDecoration: "none" }}>
        <Text style={base.contactItem}>{contact.linkedin}</Text>
      </Link>
    );
  }
  if (contact.github) {
    contactItems.push(
      <Link key="github" src={ensureUrl(contact.github)} style={{ textDecoration: "none" }}>
        <Text style={base.contactItem}>{contact.github}</Text>
      </Link>
    );
  }

  return (
    <Document>
      <Page size="A4" style={base.page}>
        {/* ── HEADER ── */}
        <View style={base.header}>
          <View style={base.headerRow}>
            <View style={base.headerLeft}>
              <Text style={base.headerJobTitle}>{jobTitle.toUpperCase()}</Text>
              {/* Name in accent color */}
              <Text style={[base.headerName, { color: accentColor }]}>{contact.name}</Text>
              {/* Contact details — each on its own full-width line */}
              <View style={base.contactCol}>
                {contactItems}
              </View>
            </View>
            {photoUrl ? (
              <Image src={photoUrl} style={base.photo} />
            ) : (
              <View style={base.photoPlaceholder} />
            )}
          </View>

          {/* Summary — NO divider rule below */}
          {summary && (
            <Text style={base.summaryText}>{summary}</Text>
          )}
        </View>

        {/* ── CONTENT ── */}
        <View style={base.content}>
          {/* Left column */}
          <View style={base.leftCol}>
            {/* Education — same typography as Experience */}
            {education.length > 0 && (
              <View>
                <Text style={[base.sectionLabel, { color: accentColor, borderBottomColor: accentColor, marginTop: 0 }]}>
                  Education
                </Text>
                {education.map((edu) => (
                  <View key={edu.id} style={base.eduRow}>
                    <Text style={base.eduInstitution}>{edu.institution}</Text>
                    <Text style={base.eduDegree}>
                      {edu.degree}{edu.field ? ` in ${edu.field}` : ""}
                    </Text>
                    {edu.gpa ? <Text style={[base.eduDegree, { color: "#888" }]}>GPA {edu.gpa}</Text> : null}
                    <Text style={[base.eduDate, { color: accentColor }]}>
                      {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Skills */}
            {allSkills.length > 0 && (
              <View>
                <Text style={[base.sectionLabel, { color: accentColor, borderBottomColor: accentColor }]}>
                  Skills
                </Text>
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
                <Text style={[base.sectionLabel, { color: accentColor, borderBottomColor: accentColor }]}>
                  Interests
                </Text>
                <Text style={base.interestsText}>{interests}</Text>
              </View>
            )}
          </View>

          {/* Right column */}
          <View style={base.rightCol}>
            {/* Experience */}
            {experience.length > 0 && (
              <View>
                <Text style={[base.sectionLabel, { color: accentColor, borderBottomColor: accentColor, marginTop: 0 }]}>
                  Experience
                </Text>
                {experience.map((exp) => (
                  <View key={exp.id} style={base.expRow} wrap={false}>
                    <Text style={[base.expDate, { color: accentColor }]}>
                      {formatDate(exp.startDate)} – {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                    </Text>
                    <Text style={base.expTitle}>{exp.title}</Text>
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
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}
