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
  gradesReleased?: boolean;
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
  /** Students don't get meetUrl; they get it from the join endpoint inside the join window. */
  hasMeetLink?: boolean;
  joinOpensAt?: string;
  joinClosesAt?: string;
  joinOpen?: boolean;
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
  | "email_changed"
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
  /** "auto" when the student opened the meeting link through the site */
  source?: "auto" | "manual" | null;
  joinedAt?: string | null;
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

// ---- quizzes ----
export type AnswersVisibility = "after_submit" | "after_close" | "never";

/** Admin shape: the answer is a letter, the same as in the JSON import. */
export interface QuizQuestionInput {
  question: string;
  options: string[];
  answer: string;
  explanation?: string;
}

export interface AdminQuiz {
  id: string;
  cohort: string;
  title: string;
  description?: string;
  published: boolean;
  timeLimitMinutes?: number;
  opensAt?: string;
  closesAt?: string;
  attemptsAllowed: number;
  showAnswers: AnswersVisibility;
  questions: (QuizQuestionInput & { id: string })[];
  attempts: number;
}

export interface QuizSummary {
  id: string;
  title: string;
  published: boolean;
  questions: number;
  opensAt?: string;
  closesAt?: string;
  timeLimitMinutes?: number;
  attempts: number;
  students: number;
}

export interface QuizResultRow {
  user: { id: string; name: string; email: string; country?: string };
  studentId?: string;
  attempts: number;
  inProgress: boolean;
  bestScore: number | null;
  total: number;
  lastSubmittedAt: string | null;
  timedOut: boolean;
}

export interface StudentQuizItem {
  id: string;
  title: string;
  description?: string;
  questions: number;
  timeLimitMinutes?: number;
  opensAt?: string;
  closesAt?: string;
  attemptsAllowed: number;
  availability: "upcoming" | "open" | "closed";
  attemptsUsed: number;
  best: { score: number; total: number; attemptId: string } | null;
  inProgress: boolean;
  lastAttemptId: string | null;
}

export interface QuizStart {
  attemptId: string;
  startedAt: string;
  deadline: string | null;
  title: string;
  description?: string;
  questions: { id: string; question: string; options: string[] }[];
  answers: Record<string, number>;
}

export interface QuizResult {
  attemptId: string;
  quizId: string;
  title: string;
  attemptNo: number;
  score: number;
  total: number;
  submittedAt: string;
  timedOut: boolean;
  answersVisible: boolean;
  answersVisibleAt: string | null;
  review:
    | { id: string; question: string; options: string[]; yourAnswer: number | null; correctIndex: number; explanation?: string }[]
    | null;
}

// ---- projects, grades, certificates ----
export type ReviewStatus = "pending" | "approved" | "changes_requested";

export interface ProjectInput {
  title?: string;
  summary?: string;
  repoUrl?: string;
  liveUrl?: string;
  videoUrl?: string;
  slidesUrl?: string;
}

export interface Submission extends ProjectInput {
  id: string;
  reviewStatus: ReviewStatus;
  feedback?: string;
  featured: boolean;
  updatedAt: string;
}

export type TaskKind = "project" | "assignment";
export type TaskMode = "team" | "individual";
export type MyTaskStatus = "not_submitted" | ReviewStatus;

/** A task as a student sees it, with where they stand on it. */
export interface StudentTask {
  id: string;
  kind: TaskKind;
  title: string;
  description: string;
  isFinal: boolean;
  mode: TaskMode;
  dueAt: string | null;
  status: MyTaskStatus;
  canEdit: boolean;
}

export interface TaskSubmissionState {
  task: Omit<StudentTask, "status" | "canEdit">;
  submission: Submission | null;
  owner: "team" | "individual";
  teamName: string | null;
  canEdit: boolean;
  lockedReason: string | null;
}

export interface AdminTask {
  id: string;
  cohort: string;
  kind: TaskKind;
  title: string;
  description?: string;
  isFinal: boolean;
  mode: TaskMode;
  dueAt?: string;
  published: boolean;
  submitted?: number;
  expected?: number;
}

export type AgendaType = "session" | "quiz" | "project" | "final_project" | "assignment";
export interface AgendaItem {
  id: string;
  type: AgendaType;
  title: string;
  at: string;
  endsAt?: string;
  label: string;
  done: boolean;
  note?: string;
  cohort: { id: string; name: string };
  url: string;
}

export interface BlogPostSummary {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string | null;
  author: string | null;
}
export interface AdminPost {
  id: string;
  cohort: string;
  slug: string;
  title: string;
  body: string;
  excerpt?: string;
  published: boolean;
  publishedAt?: string;
  updatedAt: string;
}

export type ManualPart = "research" | "collaboration" | "functionality" | "ui" | "presentation";
export type GradePart = ManualPart | "quizzes";
export type PartScores = Record<ManualPart, number | null>;
export type GradeMax = Record<GradePart, number>;

export interface MyGrades {
  released: boolean;
  max?: GradeMax;
  scores?: Record<GradePart, number | null>;
  total?: number;
  complete?: boolean;
  comment?: string | null;
}

export interface GradeRow {
  user: { id: string; name: string; email: string };
  studentId: string | null;
  team: { id: string; name: string } | null;
  scores: PartScores;
  quizzes: number;
  total: number;
  complete: boolean;
  comment: string;
  certificate: { id: string; code: string; revoked: boolean } | null;
}

export interface Certificate {
  id: string;
  code: string;
  name: string;
  studentId?: string;
  cohortName: string;
  total?: number;
  issuedAt: string;
  revokedAt?: string;
  revokedReason?: string;
}

export interface CertificateCheck {
  valid: boolean;
  code: string;
  cohortName: string;
  name?: string;
  studentId?: string | null;
  issuedAt?: string;
}

export interface AdminSubmission extends Submission {
  teamName: string | null;
  members: string[];
}

export interface ShowcaseItem {
  id: string;
  title: string;
  summary: string;
  repoUrl: string;
  liveUrl: string | null;
  videoUrl: string | null;
  slidesUrl: string | null;
  isFinal: boolean;
  team: string | null;
  members: string[];
  cohort: { name: string; slug: string };
}

// ---- notifications ----
export type NotifyCategory = "sessions" | "quizzes" | "tasks" | "projects" | "grades" | "certificates" | "applications" | "announcements" | "quizClosing" | "schedule" | "newApplications";
export type NotifyPrefs = Record<NotifyCategory, boolean>;

export interface AppNotification {
  id: string;
  category: NotifyCategory;
  title: string;
  body: string;
  url: string;
  readAt?: string;
  createdAt: string;
}
