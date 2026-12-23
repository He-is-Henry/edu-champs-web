import { http } from "./http";
import type {
  AdminSubmission,
  Certificate,
  CertificateCheck,
  GradeMax,
  GradeRow,
  ManualPart,
  MyGrades,
  ProjectInput,
  ReviewStatus,
  ShowcaseItem,
  Submission,
  SubmissionState,
} from "./types";

/** `null` clears a part; a missing key leaves it alone. */
export type ScoreInput = Partial<Record<ManualPart, number | null>>;

export const projectsApi = {
  async submission(cohortId: string) {
    const { data } = await http.get<SubmissionState>(`/cohorts/${cohortId}/submission`);
    return data;
  },
  async saveSubmission(cohortId: string, body: ProjectInput) {
    const { data } = await http.put<{ submission: Submission }>(`/cohorts/${cohortId}/submission`, body);
    return data.submission;
  },
  async grades(cohortId: string) {
    const { data } = await http.get<MyGrades>(`/cohorts/${cohortId}/grades`);
    return data;
  },
  async certificate(cohortId: string) {
    const { data } = await http.get<{ certificate: Certificate | null }>(`/cohorts/${cohortId}/certificate`);
    return data.certificate;
  },
};

export const adminProjectsApi = {
  async settings(cohortId: string, body: { gradesReleased?: boolean; submissionsCloseAt?: string | null }) {
    const { data } = await http.put<{ gradesReleased: boolean; submissionsCloseAt: string | null }>(
      `/admin/cohorts/${cohortId}/project-settings`,
      body,
    );
    return data;
  },
  async submissions(cohortId: string) {
    const { data } = await http.get<{ items: AdminSubmission[]; missing: { name: string | null; members: string[] }[] }>(
      `/admin/cohorts/${cohortId}/submissions`,
    );
    return data;
  },
  async review(id: string, body: { reviewStatus?: ReviewStatus; feedback?: string; featured?: boolean }) {
    const { data } = await http.patch<{ submission: Submission }>(`/admin/submissions/${id}`, body);
    return data.submission;
  },
  async grades(cohortId: string) {
    const { data } = await http.get<{ max: GradeMax; gradesReleased: boolean; items: GradeRow[] }>(`/admin/cohorts/${cohortId}/grades`);
    return data;
  },
  async saveGrades(cohortId: string, records: { userId: string; scores?: ScoreInput; comment?: string }[]) {
    const { data } = await http.put<{ items: GradeRow[] }>(`/admin/cohorts/${cohortId}/grades`, { records });
    return data.items;
  },
  async saveTeamGrades(cohortId: string, teamId: string, scores: ScoreInput) {
    const { data } = await http.put<{ items: GradeRow[] }>(`/admin/cohorts/${cohortId}/teams/${teamId}/grades`, { scores });
    return data.items;
  },
  async issueCertificates(cohortId: string, body: { userIds?: string[]; minTotal?: number }) {
    const { data } = await http.post<{ issued: number; skipped: number }>(`/admin/cohorts/${cohortId}/certificates`, body);
    return data;
  },
  async revokeCertificate(id: string, reason: string) {
    await http.post(`/admin/certificates/${id}/revoke`, { reason });
  },
};

export const publicProjectsApi = {
  async showcase(cohortSlug?: string) {
    const { data } = await http.get<{ items: ShowcaseItem[] }>("/public/showcase", { params: cohortSlug ? { cohort: cohortSlug } : {} });
    return data.items;
  },
  async checkCertificate(code: string) {
    const { data } = await http.get<CertificateCheck>(`/public/certificates/${encodeURIComponent(code)}`);
    return data;
  },
};
