import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Svg,
  Path,
  Link,
} from "@react-pdf/renderer";
import type { ParsedCV } from "@/types";
import { formatDate } from "@/lib/utils";

export const HELLO_DEFAULT_COLOR = "#1B2A6B";
const SIDEBAR_WIDTH = 188;
const SIDEBAR_BG = "#D6E1E9";

function ensureUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `https://${url}`;
}

// ── Line-style (outline/stroke) icons using Heroicons outline paths ──

function LocationIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <Path
        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 0 1 15 0Z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function EmailIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function PhoneIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function WebIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function LinkedInIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <Path
        d="M2 9h4v12H2z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <Path
        d="M4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

function GithubIcon({ color }: { color: string }) {
  return (
    <Svg width={11} height={11} viewBox="0 0 24 24">
      <Path
        d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"
        stroke={color} strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

// Icon inside a white circle bubble, vertically centered
function IconBubble({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: "white",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        marginRight: 9,
      }}
    >
      {children}
    </View>
  );
}

const base = StyleSheet.create({
  page: {
    flexDirection: "row",
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1a1a1a",
    backgroundColor: "#ffffff",
    // paddingTop: 26 gives recurring top padding on pages 2+
    paddingTop: 26,
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: SIDEBAR_BG,
    // marginTop: -26 pulls full-bleed on page 1 (cancels page paddingTop)
    marginTop: -26,
    paddingTop: 30,
    paddingBottom: 40,
    paddingHorizontal: 18,
  },
  main: {
    flex: 1,
    // paddingTop: 6 + page paddingTop: 26 = 32 total on page 1
    paddingTop: 6,
    paddingBottom: 36,
    paddingLeft: 26,
    paddingRight: 26,
  },
  // Photo — white circle background, cropped circle
  photoWrap: { alignItems: "center", marginBottom: 18 },
  photoCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  photo: { width: 108, height: 108, borderRadius: 54 },
  photoPlaceholder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#b0c8d8",
  },
  // Contact rows — icon bubble + text, vertically centered, uniform spacing
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  contactText: { fontSize: 8, color: "#444", flex: 1, lineHeight: 1.4 },
  // Sidebar sections
  sidebarSecTitle: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 6,
  },
  sidebarText: { fontSize: 8.5, color: "#444", lineHeight: 1.6 },
  // Main header
  nameText: {
    fontSize: 28,
    fontFamily: "Helvetica-Bold",
    marginBottom: 3,
  },
  jobTitleText: {
    fontSize: 11,
    color: "#555",
    letterSpacing: 0.3,
    marginBottom: 22,
  },
  // Sections
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    marginBottom: 6,
  },
  sectionBar: { width: 3, height: 12, borderRadius: 2, marginRight: 7 },
  sectionTitle: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.1,
    color: "#111",
  },
  sectionUnderline: { height: 1, backgroundColor: "#e4e8f4", marginBottom: 10 },
  // Experience
  expRow: { marginBottom: 11 },
  expCompany: { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 1 },
  expTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  expTitle: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "#1a1a1a", flex: 1 },
  expDate: { fontSize: 8.5, color: "#888" },
  bullet: { flexDirection: "row", marginBottom: 2.5, paddingLeft: 4 },
  bulletDot: { marginRight: 5, fontSize: 9, lineHeight: 1.45 },
  bulletText: { flex: 1, fontSize: 8.5, color: "#333", lineHeight: 1.45 },
  // Education
  eduRow: { marginBottom: 9 },
  eduInstitution: { fontSize: 9.5, fontFamily: "Helvetica-Bold" },
  eduDegree: { fontSize: 9, color: "#444", marginTop: 1 },
  eduDate: { fontSize: 8.5, color: "#888" },
  // Skills
  skillsWrap: { flexDirection: "row", flexWrap: "wrap", marginBottom: 4 },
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
  // Certifications
  certRow: { marginBottom: 7 },
  certName: { fontSize: 9, fontFamily: "Helvetica-Bold", color: "#111" },
  certMeta: { fontSize: 8.5, color: "#666" },
});

interface Props {
  data: ParsedCV;
  photoUrl?: string;
  accentColor?: string;
}

export function HelloTemplate({ data, photoUrl, accentColor = HELLO_DEFAULT_COLOR }: Props) {
  const { contact, summary, experience, education, skills, certifications, interests } = data;

  const allSkills = [
    ...(skills.technical || []),
    ...(skills.soft || []),
    ...(skills.languages || []),
  ];

  const currentTitle = experience.length > 0 ? experience[0].title : undefined;

  return (
    <Document>
      <Page size="A4" style={base.page}>
        {/* ── SIDEBAR — full-bleed via marginTop: -26 ── */}
        <View style={base.sidebar}>
          {/* Photo — white circle bg + circular crop */}
          <View style={base.photoWrap}>
            <View style={base.photoCircle}>
              {photoUrl ? (
                <Image src={photoUrl} style={base.photo} />
              ) : (
                <View style={base.photoPlaceholder} />
              )}
            </View>
          </View>

          {/* Contact details — line icon in white bubble + text, all vertically centered */}
          {contact.location && (
            <View style={base.contactItem}>
              <IconBubble><LocationIcon color={accentColor} /></IconBubble>
              <Text style={base.contactText}>{contact.location}</Text>
            </View>
          )}
          {contact.email && (
            <View style={base.contactItem}>
              <IconBubble><EmailIcon color={accentColor} /></IconBubble>
              <Link src={`mailto:${contact.email}`} style={{ textDecoration: "none", flex: 1 }}>
                <Text style={base.contactText}>{contact.email}</Text>
              </Link>
            </View>
          )}
          {contact.phone && (
            <View style={base.contactItem}>
              <IconBubble><PhoneIcon color={accentColor} /></IconBubble>
              <Text style={base.contactText}>{contact.phone}</Text>
            </View>
          )}
          {contact.website && (
            <View style={base.contactItem}>
              <IconBubble><WebIcon color={accentColor} /></IconBubble>
              <Link src={ensureUrl(contact.website)} style={{ textDecoration: "none", flex: 1 }}>
                <Text style={base.contactText}>{contact.website}</Text>
              </Link>
            </View>
          )}
          {contact.linkedin && (
            <View style={base.contactItem}>
              <IconBubble><LinkedInIcon color={accentColor} /></IconBubble>
              <Link src={ensureUrl(contact.linkedin)} style={{ textDecoration: "none", flex: 1 }}>
                <Text style={base.contactText}>{contact.linkedin}</Text>
              </Link>
            </View>
          )}
          {contact.github && (
            <View style={base.contactItem}>
              <IconBubble><GithubIcon color={accentColor} /></IconBubble>
              <Link src={ensureUrl(contact.github)} style={{ textDecoration: "none", flex: 1 }}>
                <Text style={base.contactText}>{contact.github}</Text>
              </Link>
            </View>
          )}

          {/* About me */}
          {summary && (
            <>
              <Text style={[base.sidebarSecTitle, { color: accentColor }]}>About me</Text>
              <Text style={base.sidebarText}>{summary}</Text>
            </>
          )}

          {/* Interests */}
          {interests && (
            <>
              <Text style={[base.sidebarSecTitle, { color: accentColor }]}>Interests</Text>
              <Text style={base.sidebarText}>{interests}</Text>
            </>
          )}
        </View>

        {/* ── MAIN ── */}
        <View style={base.main}>
          {/* Name + current job title (no divider) */}
          <Text style={[base.nameText, { color: accentColor }]}>{contact.name}</Text>
          {currentTitle && (
            <Text style={base.jobTitleText}>{currentTitle}</Text>
          )}

          {/* Work Experience — wrap={false} keeps each entry on one page */}
          {experience.length > 0 && (
            <View>
              <View style={base.sectionHeader}>
                <View style={[base.sectionBar, { backgroundColor: accentColor }]} />
                <Text style={base.sectionTitle}>Work Experience</Text>
              </View>
              <View style={base.sectionUnderline} />
              {experience.map((exp) => (
                <View key={exp.id} style={base.expRow} wrap={false}>
                  <Text style={[base.expCompany, { color: accentColor }]}>{exp.company}</Text>
                  <View style={base.expTitleRow}>
                    <Text style={base.expTitle}>{exp.title}</Text>
                    <Text style={base.expDate}>
                      {formatDate(exp.startDate)}
                      {" · "}
                      {exp.current ? "Present" : exp.endDate ? formatDate(exp.endDate) : ""}
                    </Text>
                  </View>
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

          {/* Education */}
          {education.length > 0 && (
            <View>
              <View style={base.sectionHeader}>
                <View style={[base.sectionBar, { backgroundColor: accentColor }]} />
                <Text style={base.sectionTitle}>Education</Text>
              </View>
              <View style={base.sectionUnderline} />
              {education.map((edu) => (
                <View key={edu.id} style={base.eduRow}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Text style={[base.eduInstitution, { color: accentColor, flex: 1 }]}>{edu.institution}</Text>
                    <Text style={base.eduDate}>
                      {formatDate(edu.startDate)} – {edu.current ? "Present" : edu.endDate ? formatDate(edu.endDate) : ""}
                    </Text>
                  </View>
                  <Text style={base.eduDegree}>
                    {edu.degree}{edu.field ? ` in ${edu.field}` : ""}
                    {edu.gpa ? ` · GPA ${edu.gpa}` : ""}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Skills */}
          {allSkills.length > 0 && (
            <View>
              <View style={base.sectionHeader}>
                <View style={[base.sectionBar, { backgroundColor: accentColor }]} />
                <Text style={base.sectionTitle}>Skills</Text>
              </View>
              <View style={base.sectionUnderline} />
              <View style={base.skillsWrap}>
                {allSkills.map((s, i) => (
                  <Text key={i} style={base.skill}>{s}</Text>
                ))}
              </View>
            </View>
          )}

          {/* Certifications */}
          {certifications && certifications.length > 0 && (
            <View>
              <View style={base.sectionHeader}>
                <View style={[base.sectionBar, { backgroundColor: accentColor }]} />
                <Text style={base.sectionTitle}>Certifications</Text>
              </View>
              <View style={base.sectionUnderline} />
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
      </Page>
    </Document>
  );
}
