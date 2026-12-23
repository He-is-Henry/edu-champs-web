import { http, refreshSession, setAccessToken } from "./http";
import type { AuthResponse, AuthSession, Cohort, Enrollment, LoginEvent, User } from "./types";

export const authApi = {
  /** Anyone can sign up. `inviteCode` is optional and adds them to that cohort. */
  async signup(body: {
    inviteCode?: string;
    name: string;
    email: string;
    password: string;
    country: string;
    timezone?: string;
  }) {
    const { data } = await http.post<AuthResponse>("/auth/signup", body);
    setAccessToken(data.accessToken);
    return data;
  },

  async login(body: { email: string; password: string }) {
    const { data } = await http.post<AuthResponse>("/auth/login", body);
    setAccessToken(data.accessToken);
    return data;
  },

  /** Restores a session from the refresh cookie (used on page load). */
  restore: refreshSession,

  async logout() {
    try {
      await http.post("/auth/logout");
    } finally {
      setAccessToken(null);
    }
  },

  async me() {
    const { data } = await http.get<{ user: User; enrollments: Enrollment[] }>("/auth/me");
    return data;
  },

  async join(inviteCode: string) {
    const { data } = await http.post<{ cohort: Pick<Cohort, "id" | "name" | "slug"> }>("/auth/join", {
      inviteCode,
    });
    return data;
  },

  async updateProfile(body: { timezone?: string; country?: string }) {
    const { data } = await http.patch<{ user: User }>("/auth/me", body);
    return data.user;
  },

  /** Needs the current password. Other devices are signed out. */
  async changeEmail(body: { currentPassword: string; newEmail: string }) {
    const { data } = await http.post<{ user: User; otherSessionsRevoked: number }>("/auth/change-email", body);
    return data;
  },

  async changePassword(body: { currentPassword: string; newPassword: string }) {
    const { data } = await http.post<{ otherSessionsRevoked: number }>("/auth/change-password", body);
    return data;
  },

  async sessions() {
    const { data } = await http.get<{ items: AuthSession[] }>("/auth/sessions");
    return data.items;
  },

  async revokeSession(id: string) {
    await http.delete(`/auth/sessions/${id}`);
  },

  async revokeOthers() {
    const { data } = await http.post<{ revoked: number }>("/auth/sessions/revoke-others");
    return data.revoked;
  },

  async loginHistory() {
    const { data } = await http.get<{ items: LoginEvent[] }>("/auth/login-history");
    return data.items;
  },
};
