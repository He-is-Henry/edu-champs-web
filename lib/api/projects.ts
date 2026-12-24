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
  TaskSubmissionState,
  StudentTask,
  AdminTask,
  TaskKind,
  TaskMode,
} from "./types";

/** `null` clears a part; a missing key leaves it alone. */
export type ScoreInput = Partial<Record<ManualPart, number | null>>;

export const projectsApi = {
  async tasks(cohortId: string) {
    const { data } = await http.get<{ items: StudentTask[] }>(`/cohorts/${cohortId}/tasks`);
    return data.items;
  },
  async submission(cohortId: string, taskId: string) {
    const { data } = await http.get<TaskSubmissionState>(`/cohorts/${cohortId}/tasks/${taskId}/submission`);
    return data;
  },
  async saveSubmission(cohortId: string, taskId: string, body: ProjectInput) {
    const { data } = await http.put<{ submission: Submission }>(`/cohorts/${cohortId}/tasks/${taskId}/submission`, body);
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
  async settings(cohortId: string, body: { gradesReleased?: boolean }) {
    const { data } = await http.put<{ gradesReleased: boolean }>(
      `/admin/cohorts/${cohortId}/project-settings`,
      body,
    );
    return data;
  },
  async tasks(cohortId: string) {
    const { data } = await http.get<{ items: AdminTask[] }>(`/admin/cohorts/${cohortId}/tasks`);
    return data.items;
  },
  async createTask(
    cohortId: string,
    body: { kind: TaskKind; title: string; description?: string; isFinal?: boolean; mode?: TaskMode; dueAt?: string | null; published?: boolean },
  ) {
    const { data } = await http.post<AdminTask>(`/admin/cohorts/${cohortId}/tasks`, body);
    return data;
  },
  async task(id: string) {
    const { data } = await http.get<AdminTask>(`/admin/tasks/${id}`);
    return data;
  },
  async updateTask(
    id: string,
    body: { title?: string; description?: string; isFinal?: boolean; mode?: TaskMode; dueAt?: string | null; published?: boolean },
  ) {
    const { data } = await http.patch<AdminTask>(`/admin/tasks/${id}`, body);
    return data;
  },
  async deleteTask(id: string) {
    await http.delete(`/admin/tasks/${id}`);
  },
  async taskSubmissions(taskId: string) {
    const { data } = await http.get<{ task: AdminTask; items: AdminSubmission[]; missing: { name: string | null; members: string[] }[] }>(
      `/admin/tasks/${taskId}/submissions`,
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

import type { AdminPost, AgendaItem, BlogPostSummary } from "./types";

export const agendaApi = {
  async get() {
    const { data } = await http.get<{ items: AgendaItem[]; undated: AgendaItem[] }>("/agenda");
    return data;
  },
};

export const adminBlogApi = {
  async list(cohortId: string) {
    const { data } = await http.get<{ items: AdminPost[] }>(`/admin/cohorts/${cohortId}/posts`);
    return data.items;
  },
  async create(cohortId: string, body: { title: string; body: string; published?: boolean }) {
    const { data } = await http.post<AdminPost>(`/admin/cohorts/${cohortId}/posts`, body);
    return data;
  },
  async get(id: string) {
    const { data } = await http.get<AdminPost>(`/admin/posts/${id}`);
    return data;
  },
  async update(id: string, body: { title?: string; body?: string; published?: boolean }) {
    const { data } = await http.patch<AdminPost>(`/admin/posts/${id}`, body);
    return data;
  },
  async remove(id: string) {
    await http.delete(`/admin/posts/${id}`);
  },
};

export const publicBlogApi = {
  async list(cohortSlug: string) {
    const { data } = await http.get<{ cohort: { name: string; slug: string }; items: BlogPostSummary[] }>(`/public/cohorts/${cohortSlug}/posts`);
    return data;
  },
  async get(cohortSlug: string, postSlug: string) {
    const { data } = await http.get<{
      cohort: { name: string; slug: string };
      post: BlogPostSummary & { body: string };
    }>(`/public/cohorts/${cohortSlug}/posts/${postSlug}`);
    return data;
  },
};
