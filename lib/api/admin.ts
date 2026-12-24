import { http } from "./http";
import type {
  Application,
  ApplicationStatus,
  AttendanceStatus,
  AuthSession,
  ClassSession,
  Cohort,
  Enrollment,
  LoginEvent,
  Page,
  RosterItem,
  Stats,
  Team,
  User,
} from "./types";

export interface CohortInput {
  name: string;
  description?: string;
  status?: Cohort["status"];
  startDate?: string;
  endDate?: string;
}

export interface SessionInput {
  title: string;
  kind: "live" | "team";
  startsAt: string;
  endsAt: string;
  sprint?: string;
  meetUrl?: string;
  recordingUrl?: string;
  notes?: string;
}

export interface UserFilters {
  q?: string;
  cohort?: string;
  country?: string;
  status?: string;
  role?: string;
  page?: number;
  limit?: number;
}

export const adminApi = {
  async loginEvents(params: { before?: string | null; type?: string }) {
    const { data } = await http.get<{ items: LoginEvent[]; nextBefore: string | null }>("/admin/login-events", {
      params: { limit: 50, ...(params.before ? { before: params.before } : {}), ...(params.type ? { type: params.type } : {}) },
    });
    return data;
  },
  async stats() {
    const { data } = await http.get<Stats>("/admin/stats");
    return data;
  },

  // cohorts
  async cohorts() {
    const { data } = await http.get<{ items: Cohort[] }>("/admin/cohorts");
    return data.items;
  },
  async createCohort(body: CohortInput) {
    const { data } = await http.post<Cohort>("/admin/cohorts", body);
    return data;
  },
  async cohort(id: string) {
    const { data } = await http.get<{ cohort: Cohort; teams: Team[]; sessions: ClassSession[]; members: number }>(
      `/admin/cohorts/${id}`,
    );
    return data;
  },
  async updateCohort(id: string, body: Partial<CohortInput>) {
    const { data } = await http.patch<Cohort>(`/admin/cohorts/${id}`, body);
    return data;
  },
  async updateInvite(id: string, body: { enabled?: boolean; regenerate?: boolean; expiresAt?: string | null }) {
    const { data } = await http.put<NonNullable<Cohort["invite"]>>(`/admin/cohorts/${id}/invite`, body);
    return data;
  },

  // members and teams
  async members(cohortId: string) {
    const { data } = await http.get<{ items: Enrollment[] }>(`/admin/cohorts/${cohortId}/members`);
    return data.items;
  },
  async updateMember(cohortId: string, userId: string, body: { team?: string | null; status?: Enrollment["status"] }) {
    const { data } = await http.patch<Enrollment>(`/admin/cohorts/${cohortId}/members/${userId}`, body);
    return data;
  },
  async removeMember(cohortId: string, userId: string, reason: string) {
    const { data } = await http.post<Enrollment>(`/admin/cohorts/${cohortId}/members/${userId}/remove`, { reason });
    return data;
  },
  async restoreMember(cohortId: string, userId: string) {
    const { data } = await http.post<Enrollment>(`/admin/cohorts/${cohortId}/members/${userId}/restore`);
    return data;
  },
  async createTeam(cohortId: string, body: { name: string; project?: string }) {
    const { data } = await http.post<Team>(`/admin/cohorts/${cohortId}/teams`, body);
    return data;
  },
  async deleteTeam(teamId: string) {
    await http.delete(`/admin/teams/${teamId}`);
  },

  // sessions and attendance
  async createSession(cohortId: string, body: SessionInput) {
    const { data } = await http.post<ClassSession>(`/admin/cohorts/${cohortId}/sessions`, body);
    return data;
  },
  async updateSession(id: string, body: Partial<SessionInput>) {
    const { data } = await http.patch<ClassSession>(`/admin/class-sessions/${id}`, body);
    return data;
  },
  async deleteSession(id: string) {
    await http.delete(`/admin/class-sessions/${id}`);
  },
  async roster(sessionId: string) {
    const { data } = await http.get<{ session: ClassSession; items: RosterItem[] }>(
      `/admin/class-sessions/${sessionId}/attendance`,
    );
    return data;
  },
  async saveAttendance(sessionId: string, records: { userId: string; status: AttendanceStatus }[]) {
    const { data } = await http.put<{ saved: number }>(`/admin/class-sessions/${sessionId}/attendance`, { records });
    return data;
  },

  // users
  async users(filters: UserFilters = {}) {
    const { data } = await http.get<Page<User>>("/admin/users", { params: filters });
    return data;
  },
  async createUser(body: { name: string; email: string; country?: string; role?: User["role"]; cohortId?: string }) {
    const { data } = await http.post<{ user: User; tempPassword: string }>("/admin/users", body);
    return data;
  },
  async user(id: string) {
    const { data } = await http.get<{
      user: User;
      enrollments: Enrollment[];
      sessions: AuthSession[];
      events: LoginEvent[];
    }>(`/admin/users/${id}`);
    return data;
  },
  /** Suspending needs a reason. Reactivating does not. */
  async updateUser(id: string, body: Partial<Pick<User, "name" | "country" | "role" | "status">> & { reason?: string }) {
    const { data } = await http.patch<User>(`/admin/users/${id}`, body);
    return data;
  },
  async revokeAll(id: string) {
    const { data } = await http.post<{ revoked: number }>(`/admin/users/${id}/revoke-sessions`);
    return data.revoked;
  },
  async revokeSession(userId: string, sessionId: string) {
    await http.delete(`/admin/users/${userId}/sessions/${sessionId}`);
  },
  async resetPassword(id: string) {
    const { data } = await http.post<{ tempPassword: string }>(`/admin/users/${id}/reset-password`);
    return data.tempPassword;
  },

  // applications
  async applications(cohortId: string, status?: ApplicationStatus) {
    const { data } = await http.get<{ items: Application[]; counts: Record<ApplicationStatus, number> }>(
      `/admin/cohorts/${cohortId}/applications`,
      { params: status ? { status } : undefined },
    );
    return data;
  },
  async setApplicationSettings(cohortId: string, body: { open?: boolean; closesAt?: string | null }) {
    const { data } = await http.put<Cohort>(`/admin/cohorts/${cohortId}/applications-settings`, body);
    return data;
  },
  async acceptApplication(id: string) {
    const { data } = await http.post<{ application: Application; studentId?: string }>(
      `/admin/applications/${id}/accept`,
    );
    return data;
  },
  async rejectApplication(id: string, reason?: string) {
    const { data } = await http.post<Application>(`/admin/applications/${id}/reject`, { reason });
    return data;
  },
};
