export const SITE_NAME = "Edu-Champs";
export const SITE_TAGLINE = "Learn to build real things, together";
export const SITE_DESCRIPTION =
  "Edu-Champs is a project-based coding programme. Join a cohort, learn what your project needs, build it in a team and finish with work you can show. Beginners welcome.";

/** Set NEXT_PUBLIC_SITE_URL in production (e.g. https://educhamps.com). Used for canonical URLs, sitemap and social cards. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
