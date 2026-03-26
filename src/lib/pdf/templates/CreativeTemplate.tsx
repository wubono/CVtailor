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

export const CREATIVE_DEFAULT_COLOR = "#65A30D";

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
    // paddingTop gives recurring top padding on pages 2+
    paddingTop: 20,
  },
  // Header — full-bleed, pulled up via marginTop: -20 on page 1
  header: {
    flexDirection: "row",
    alignItems: "center",
    // backgroundColor set inline to accentColor
    paddingHorizontal: 32,
    paddingVertical: 24,
    marginTop: -20, // cancels page paddingTop so header is flush to top on page 1
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 20,
    flexShrink: 0,
  },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginRight: 20,
    flexShrink: 0,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    color: "#ffffff",
  },
  // Contact: two rows inside header
  contactLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 3,
  },
  contactText: {
    fontSize: 8,
    color: "rgba(255,255,255,0.9)",
  },
  contactSep: {
    fontSize: 8,
    color: "rgba(255,255,255,0.5)",
    marginHorizontal: 5,
  },
  // Body
  body: {
    flexDirection: "row",
    flex: 1,
  },
  leftCol: {
    width: 175,
    backgroundColor: "#FAFFFE",
    padding: 20,
  },
  rightCol: {
    flex: 1,
    padding: 20,
    borderLeftWidth: 1,
    borderLeftColor: "#e8f5e9",
    borderLeftStyle: "solid",
  },
  // Section titles
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 6,
  },
  sectionUnderline: {
    height: 1.5,
    marginBottom: 8,
  },
  // Summary / text blocks
  bodyText: {
    fontSize: 8.5,
    color: "#444",
    lineHeight: 1.5,
  },
  // Skills
  skillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 4,
  },
  skill: {
    fontSize: 8,
    paddingVertical: 2.5,
    paddingHorizontal: 7,
    borderRadius: 4,
    marginRight: 5,
    marginBottom: 5,
    backgroundColor: "#EFF3F6",
    color: "#4A5568",
  },
  // Date badge
  dateBadge: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  // Education — same weight as experience
  eduRow: {
    marginBottom: 12,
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
    marginBottom: 4,
    lineHeight: 1.4,
  },
  // Experience card
  expCard: {
    marginBottom: 14,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftStyle: "solid",
  },
  expCompanyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  expCompany: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111",
    flex: 1,
    marginRight: 8,
  },
  expTitle: {
    fontSize: 9,
    color: "#555",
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
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
  accentColor?: string;
}

export function CreativeTemplate({ data, photoUrl, accentColor = CREATIVE_DEFAULT_COLOR }: Props) {
  const { contact, summary, experience, education, skills, certifications, interests } = data;

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ];

  // Line 1: phone, email, location
  const line1: React.ReactElement[] = [];
  if (contact.phone) {
    line1.push(<Text key="phone" style={base.contactText}>{contact.phone}</Text>);
  }
  if (contact.email) {
    line1.push(
      <Link key="email" src={`mailto:${contact.email}`} style={{ textDecoration: "none" }}>
        <Text style={base.contactText}>{contact.email}</Text>
      </Link>
    );
  }
  if (contact.location) {
    line1.push(<Text key="location" style={base.contactText}>{contact.location}</Text>);
  }

  // Line 2: linkedin, website, github
  const line2: React.ReactElement[] = [];
  if (contact.linkedin) {
    line2.push(
      <Link key="linkedin" src={ensureUrl(contact.linkedin)} style={{ textDecoration: "none" }}>
        <Text style={base.contactText}>{contact.linkedin}</Text>
      </Link>
    );
  }
  if (contact.website) {
    line2.push(
      <Link key="website" src={ensureUrl(contact.website)} style={{ textDecoration: "none" }}>
        <Text style={base.contactText}>{contact.website}</Text>
      </Link>
    );
  }
  if (contact.github) {
    line2.push(
      <Link key="github" src={ensureUrl(contact.github)} style={{ textDecoration: "none" }}>
        <Text style={base.contactText}>{contact.github}</Text>
      </Link>
    );
  }

  return (
    <Document>
      <Page size="A4" style={base.page}>
        {/* ── HEADER — full-bleed primary green, white text ── */}
        <View style={[base.header, { backgroundColor: accentColor }]}>
          {photoUrl ? (
            <Image src={photoUrl} style={base.photo} />
          ) : (
            <View style={base.photoPlaceholder} />
          )}
          <View style={base.headerInfo}>
            <Text style={base.headerName}>{contact.name}</Text>
            {/* Line 1: phone · email · location */}
            {line1.length > 0 && (
              <View style={base.contactLine}>
                {line1.map((item, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <Text style={base.contactSep}>·</Text>}
                    {item}
                  </React.Fragment>
                ))}
              </View>
            )}
            {/* Line 2: linkedin · website · github */}
            {line2.length > 0 && (
              <View style={base.contactLine}>
                {line2.map((item, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <Text style={base.contactSep}>·</Text>}
                    {item}
                  </React.Fragment>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* ── BODY ── */}
        <View style={base.body}>
          {/* Left column */}
          <View style={base.leftCol}>
            {/* About */}
            {summary && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor, marginTop: 0 }]}>About</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                <Text style={base.bodyText}>{summary}</Text>
              </View>
            )}

            {/* Skills */}
            {allSkills.length > 0 && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor }]}>Skills</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                <View style={base.skillsWrap}>
                  {allSkills.map((s, i) => (
                    <Text key={i} style={base.skill}>{s}</Text>
                  ))}
                </View>
              </View>
            )}

            {/* Education — date badge below school name, larger typography */}
            {education.length > 0 && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor }]}>Education</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                {education.map((edu) => (
                  <View key={edu.id} style={base.eduRow}>
                    <Text style={base.eduInstitution}>{edu.institution}</Text>
                    <Text style={base.eduDegree}>
                      {edu.degree}{edu.field ? ` in ${edu.field}` : ""}
                    </Text>
                    <Text style={[base.dateBadge, { backgroundColor: accentColor }]}>
                      {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Interests */}
            {interests && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor }]}>Interests</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                <Text style={base.bodyText}>{interests}</Text>
              </View>
            )}
          </View>

          {/* Right column */}
          <View style={base.rightCol}>
            {/* Work Experience — date badge aligned right on same line as company */}
            {experience.length > 0 && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor, marginTop: 0 }]}>Work Experience</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                {experience.map((exp) => (
                  <View key={exp.id} style={[base.expCard, { borderLeftColor: accentColor }]} wrap={false}>
                    {/* Company name + date badge on the same row */}
                    <View style={base.expCompanyRow}>
                      <Text style={base.expCompany}>{exp.company}</Text>
                      <Text style={[base.dateBadge, { backgroundColor: accentColor }]}>
                        {formatDate(exp.startDate)} – {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                      </Text>
                    </View>
                    <Text style={base.expTitle}>{exp.title}</Text>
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

            {/* Certifications */}
            {certifications && certifications.length > 0 && (
              <View>
                <Text style={[base.sectionTitle, { color: accentColor }]}>Certifications</Text>
                <View style={[base.sectionUnderline, { backgroundColor: accentColor }]} />
                {certifications.map((cert) => (
                  <View key={cert.id} style={base.certRow}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={[base.certName, { flex: 1 }]}>{cert.name}</Text>
                      <Text style={base.certMeta}>{cert.date}</Text>
                    </View>
                    <Text style={base.certMeta}>{cert.issuer}</Text>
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
