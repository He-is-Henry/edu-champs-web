export type Role = "admin" | "student";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  country?: string;
  timezone?: string;
  status: "active" | "suspended";
  suspendedReason?: string;
  suspendedAt?: string;
  mustChangePassword: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  expiresIn: number;
}

export interface Sprint {
  name: string;
  startsAt?: string;
  endsAt?: string;
}

export interface Cohort {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: "draft" | "active" | "completed";
  startDate?: string;
  endDate?: string;
  sprints: Sprint[];
  invite?: { code?: string; enabled: boolean; expiresAt?: string };
  applications?: { open: boolean; closesAt?: string | null };
  members?: number;
  pendingApplications?: number;
}

/** What anyone can see about a cohort that is taking applications. */
export interface OpenCohort {
  id: string;
  name: string;
  slug: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  sprints: Sprint[];
  closesAt: string | null;
}

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type ApplicationStatus = "pending" | "enrolled" | "rejected";

export interface Application {
  id: string;
  cohort: string;
  name: string;
  email: string;
  country: string;
  level: ExperienceLevel;
  github?: string;
  motivation: string;
  status: ApplicationStatus;
  rejectionReason?: string;
  decidedAt?: string;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  project?: string;
  cohort?: string;
}

export interface Enrollment {
  id: string;
  user: string | User;
  cohort: Cohort;
  team: Team | null;
  /** Issued when they join, e.g. EC5C-0001 */
  studentId?: string;
  status: "active" | "completed" | "withdrawn" | "removed";
  removedReason?: string;
  removedAt?: string;
  createdAt: string;
}

export type AttendanceStatus = "present" | "late" | "absent" | "excused";

export interface ClassSession {
  id: string;
  cohort: string;
  sprint?: string;
  title: string;
  kind: "live" | "team";
  startsAt: string;
  endsAt: string;
  meetUrl?: string;
  recordingUrl?: string;
  notes?: string;
  myAttendance?: AttendanceStatus | null;
}

export interface DeviceInfo {
  browser?: string;
  os?: string;
  type?: string;
}
export interface LocationInfo {
  country?: string;
  region?: string;
  city?: string;
  label?: string;
}

export interface AuthSession {
  id: string;
  ip?: string;
  device?: DeviceInfo;
  location?: LocationInfo;
  lastUsedAt: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  revokedReason?: string;
  current?: boolean;
  active?: boolean;
}

export type LoginEventType =
  | "signup"
  | "login"
  | "login_failed"
  | "logout"
  | "session_revoked"
  | "password_changed"
  | "password_reset"
  | "account_suspended";

export interface LoginEvent {
  id: string;
  type: LoginEventType;
  email?: string;
  reason?: string;
  ip?: string;
  device?: DeviceInfo;
  location?: LocationInfo;
  actor?: { id: string; name: string } | null;
  user?: { id: string; name: string; email: string } | null;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Stats {
  users: number;
  students: number;
  cohorts: number;
  pendingApplications: number;
  activeSessions: number;
  byCountry: { country: string; count: number }[];
  recentEvents: LoginEvent[];
}

export interface RosterItem {
  user: { id: string; name: string; email: string; country?: string };
  status: AttendanceStatus | null;
}

export interface MemberSummary {
  id: string;
  name: string;
  country: string | null;
  team: { id: string; name: string } | null;
  status: "active" | "completed" | "withdrawn";
  joinedAt: string;
  isMe: boolean;
}

export interface PublicProfile {
  id: string;
  name: string;
  country: string | null;
  memberSince: string;
  cohorts: { id: string; name: string; status: "active" | "completed"; joinedAt: string; team: string | null }[];
}
