export const SITE_NAME = "Edu-Champs";
export const SITE_TAGLINE = "Learn together, one cohort at a time";
export const SITE_DESCRIPTION =
  "Edu-Champs runs structured cohorts with live online sessions, teams and a record of your progress. See which cohorts are open and apply.";

/** Set NEXT_PUBLIC_SITE_URL in production (e.g. https://educhamps.com). Used for canonical URLs, sitemap and social cards. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Edu-Champs runs on West Africa Time. Session times are shown in the viewer's timezone next to this clock. */
export const ORG_TIMEZONE = "Africa/Lagos";
