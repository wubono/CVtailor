import * as cheerio from "cheerio";
import type { FetchJobResponse } from "@/types";

const BLOCKED_DOMAINS = [
  "linkedin.com",
  "indeed.com",
  "glassdoor.com",
  "monster.com",
];

function isLikelyBlocked(url: string): boolean {
  return BLOCKED_DOMAINS.some((d) => url.includes(d));
}

function toTitleCase(str: string): string {
  return str
    .split(/[\s-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ")
    .trim();
}

/** Extract company name from the URL itself as a fallback. */
function extractCompanyFromUrl(rawUrl: string): string | null {
  try {
    const { hostname, pathname } = new URL(rawUrl);
    const host = hostname.replace(/^www\./, "");

    // Known ATS platforms: company lives in path segment
    const boardPathIndex: Record<string, number> = {
      "lever.co": 1,       // jobs.lever.co/company/...
      "greenhouse.io": 1,  // boards.greenhouse.io/company/...
      "ashbyhq.com": 1,    // jobs.ashbyhq.com/company/...
      "workable.com": 1,   // apply.workable.com/company/...
      "jobvite.com": 1,
      "smartrecruiters.com": 1,
    };
    for (const [board, idx] of Object.entries(boardPathIndex)) {
      if (host.includes(board)) {
        const seg = pathname.split("/").filter(Boolean)[idx];
        if (seg) return toTitleCase(seg.replace(/-/g, " "));
      }
    }

    // BambooHR: company is the subdomain (company.bamboohr.com)
    if (host.includes("bamboohr.com")) {
      const sub = hostname.split(".")[0];
      if (sub && sub !== "app") return toTitleCase(sub);
    }

    // Direct company site: use the SLD (e.g. stripe.com → Stripe)
    const parts = host.split(".");
    const sld = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    const generic = ["careers", "jobs", "apply", "hire", "talent", "work", "team"];
    if (!generic.includes(sld)) return toTitleCase(sld);
  } catch {
    // ignore
  }
  return null;
}

export async function fetchJobFromUrl(
  url: string
): Promise<FetchJobResponse & { blocked: boolean }> {
  if (isLikelyBlocked(url)) {
    return {
      jobTitle: null,
      companyName: null,
      description: "",
      source: "url",
      blocked: true,
    };
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return { jobTitle: null, companyName: null, description: "", source: "url", blocked: true };
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    // Remove noise
    $("script, style, nav, footer, header, [class*='cookie'], [class*='banner']").remove();

    const title =
      $("h1").first().text().trim() ||
      $("title").text().replace(/[-|].*/, "").trim() ||
      null;

    const companySelectors = [
      "[class*='company']",
      "[class*='employer']",
      "[class*='organization']",
      '[itemprop="hiringOrganization"]',
    ];
    let company: string | null = null;
    for (const sel of companySelectors) {
      const text = $(sel).first().text().trim();
      if (text && text.length < 100) {
        company = text;
        break;
      }
    }

    const bodyText = $("body").text().replace(/\s+/g, " ").trim();

    if (bodyText.length < 200) {
      return { jobTitle: title, companyName: company, description: "", source: "url", blocked: true };
    }

    // Fallback: extract company from URL if HTML scraping found nothing
    if (!company) {
      company = extractCompanyFromUrl(url);
    }

    return {
      jobTitle: title,
      companyName: company,
      description: bodyText.slice(0, 6000),
      source: "url",
      blocked: false,
    };
  } catch {
    return { jobTitle: null, companyName: null, description: "", source: "url", blocked: true };
  }
}
