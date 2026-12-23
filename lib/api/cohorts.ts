import { http } from "./http";
import type { ClassSession, Cohort, Enrollment, MemberSummary, Team, User } from "./types";

export interface CohortDetail {
  cohort: Cohort;
  enrollment: Enrollment | null;
  team: Team | null;
  teammates: Pick<User, "id" | "name" | "country">[];
  sessions: ClassSession[];
  attendance: { attended: number; heldSoFar: number; total: number };
}

export const cohortsApi = {
  async mine() {
    const { data } = await http.get<{ items: Enrollment[] }>("/cohorts/mine");
    return data.items;
  },

  async members(id: string) {
    const { data } = await http.get<{ items: MemberSummary[] }>(`/cohorts/${id}/members`);
    return data.items;
  },

  async get(id: string) {
    const { data } = await http.get<CohortDetail>(`/cohorts/${id}`);
    return data;
  },
  /** Returns the meeting link (only inside the join window) and records attendance. */
  async join(cohortId: string, sessionId: string) {
    const { data } = await http.post<{ url: string }>(`/cohorts/${cohortId}/sessions/${sessionId}/join`);
    return data.url;
  },
};
