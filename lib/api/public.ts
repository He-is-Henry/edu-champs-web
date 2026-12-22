import { http } from "./http";
import type { ExperienceLevel, OpenCohort } from "./types";

/** Name, email and country come from the logged-in account. */
export interface ApplicationInput {
  level: ExperienceLevel;
  github?: string;
  motivation: string;
}

/** Cohort listings are public. Applying needs a login (the token is added automatically). */
export const publicApi = {
  async cohorts() {
    const { data } = await http.get<{ items: OpenCohort[] }>("/public/cohorts");
    return data.items;
  },
  async cohort(slug: string) {
    const { data } = await http.get<OpenCohort>(`/public/cohorts/${encodeURIComponent(slug)}`);
    return data;
  },
  async apply(slug: string, body: ApplicationInput) {
    const { data } = await http.post<{ ok: true; cohort: { name: string; slug: string } }>(
      `/public/cohorts/${encodeURIComponent(slug)}/apply`,
      body,
    );
    return data;
  },
  async myApplications() {
    const { data } = await http.get<{
      items: { id: string; status: "pending" | "enrolled" | "rejected"; cohort: { name: string; slug: string }; createdAt: string }[];
    }>("/public/my-applications");
    return data.items;
  },
};
