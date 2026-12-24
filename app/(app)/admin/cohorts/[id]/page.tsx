"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AnnounceCard, BlogAdminCard, TasksAdminCard } from "@/components/admin/CohortExtras";
import { ApplicationsCard } from "@/components/admin/ApplicationsCard";
import { CopyButton } from "@/components/CopyButton";
import { ReasonPrompt } from "@/components/ReasonPrompt";
import { ViewAsButton } from "@/components/ViewAsButton";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  PageLoader,
  Select,
  Table,
  Td,
} from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { adminQuizzesApi } from "@/lib/api/quizzes";
import { apiError } from "@/lib/api/http";
import type { ClassSession, Cohort, Enrollment, Team, User } from "@/lib/api/types";
import { fmtDateTime, localInputToIso, timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function InviteCard({ cohort, onChange }: { cohort: Cohort; onChange: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const invite = cohort.invite;
  const link = typeof window !== "undefined" ? `${window.location.origin}/signup?invite=${invite?.code ?? ""}` : "";

  async function update(body: Parameters<typeof adminApi.updateInvite>[1], confirm?: string) {
    if (confirm && !window.confirm(confirm)) return;
    setError(null);
    try {
      await adminApi.updateInvite(cohort.id, body);
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <Card
      title="Direct invite (optional)"
      action={<Badge tone={invite?.enabled ? "green" : "slate"}>{invite?.enabled ? "On" : "Off"}</Badge>}
    >
      <div className="space-y-3">
        <p className="text-xs text-slate-500">
          Anyone with this code can join without applying. Leave it off to admit people only through applications.
        </p>
        <ErrorBanner message={error} />
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-md bg-slate-100 px-3 py-1.5 font-mono text-base tracking-widest">{invite?.code}</code>
          <CopyButton text={invite?.code ?? ""} label="Copy code" />
          <CopyButton text={link} label="Copy link" />
        </div>
        <p className="break-all text-xs text-slate-500">{link}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => update({ enabled: !invite?.enabled })}>
            {invite?.enabled ? "Turn off" : "Turn on"}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => update({ regenerate: true }, "Generate a new code? The old code and link stop working immediately.")}
          >
            New code
          </Button>
        </div>
      </div>
    </Card>
  );
}

function QuizzesCard({ cohortId }: { cohortId: string }) {
  const { data, loading, error, reload } = useAsync(() => adminQuizzesApi.list(cohortId), [cohortId]);
  return (
    <Card
      title="Quizzes"
      action={
        <Link href={`/admin/cohorts/${cohortId}/quizzes/new`}>
          <Button size="sm">New quiz</Button>
        </Link>
      }
    >
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBanner message={error} onRetry={reload} />
      ) : !data?.length ? (
        <Empty>No quizzes yet.</Empty>
      ) : (
        <Table head={["Quiz", "Questions", "Taken by", "Status"]}>
          {data.map((q) => (
            <tr key={q.id}>
              <Td>
                <Link href={`/admin/quizzes/${q.id}`} className="font-medium text-teal-700 hover:underline">
                  {q.title}
                </Link>
              </Td>
              <Td>{q.questions}</Td>
              <Td>{q.students}</Td>
              <Td>
                <Badge tone={q.published ? "green" : "slate"}>{q.published ? "Published" : "Draft"}</Badge>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

function TeamsCard({ cohortId, teams, onChange }: { cohortId: string; teams: Team[]; onChange: () => void }) {
  const [name, setName] = useState("");
  const [project, setProject] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createTeam(cohortId, { name, project: project || undefined });
      setName("");
      setProject("");
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function remove(t: Team) {
    if (!window.confirm(`Delete ${t.name}? Its members become unassigned.`)) return;
    try {
      await adminApi.deleteTeam(t.id);
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <Card title="Teams">
      <div className="space-y-3">
        <ErrorBanner message={error} />
        {teams.length ? (
          <ul className="divide-y divide-slate-100 text-sm">
            {teams.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2">
                <div>
                  <div className="font-medium">{t.name}</div>
                  {t.project && <div className="text-slate-500">{t.project}</div>}
                </div>
                <Button variant="ghost" size="sm" onClick={() => remove(t)}>
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No teams yet.</Empty>
        )}
        <form onSubmit={add} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input required placeholder="Team name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Project" value={project} onChange={(e) => setProject(e.target.value)} />
          <Button type="submit">Add</Button>
        </form>
      </div>
    </Card>
  );
}

function MembersCard({ cohortId, teams }: { cohortId: string; teams: Team[] }) {
  const { data, loading, error, reload } = useAsync(() => adminApi.members(cohortId), [cohortId]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  async function restore(m: Enrollment) {
    setActionError(null);
    try {
      await adminApi.restoreMember(cohortId, (m.user as User).id);
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  async function assign(m: Enrollment, team: string) {
    setActionError(null);
    const userId = (m.user as User).id;
    try {
      await adminApi.updateMember(cohortId, userId, { team: team || null });
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  async function setStatus(m: Enrollment, status: Enrollment["status"]) {
    setActionError(null);
    try {
      await adminApi.updateMember(cohortId, (m.user as User).id, { status });
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  return (
    <Card title={`Members${data ? ` (${data.filter((m) => m.status !== "removed").length})` : ""}`}>
      <div className="space-y-3">
        <ErrorBanner message={error ?? actionError} />
        {loading && !data ? (
          <PageLoader />
        ) : data?.length ? (
          <Table head={["Name", "ID", "Country", "Team", "Status", "Last login", ""]}>
            {data.map((m) => {
              const u = m.user as User;
              const removed = m.status === "removed";
              return (
                <tr key={m.id} className={removed ? "bg-red-50/40" : undefined}>
                  <Td>
                    <Link href={`/admin/users/${u.id}`} className="font-medium text-teal-800 hover:underline">
                      {u.name}
                    </Link>
                    <div className="text-xs text-slate-500">{u.email}</div>
                    {removed && (
                      <div className="mt-1 text-xs text-red-700">
                        Removed{m.removedAt ? ` ${timeAgo(m.removedAt)}` : ""}: {m.removedReason}
                      </div>
                    )}
                    {removing === u.id && (
                      <div className="mt-2 min-w-72">
                        <ReasonPrompt
                          title={`Remove ${u.name} from this cohort? Their account and other cohorts are not affected.`}
                          confirmLabel="Remove from cohort"
                          onCancel={() => setRemoving(null)}
                          onSubmit={async (reason) => {
                            await adminApi.removeMember(cohortId, u.id, reason);
                            setRemoving(null);
                            await reload();
                          }}
                        />
                      </div>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{m.studentId ?? "—"}</Td>
                  <Td>{u.country ?? "—"}</Td>
                  <Td>
                    <Select value={m.team?.id ?? ""} disabled={removed} onChange={(e) => assign(m, e.target.value)} className="min-w-36">
                      <option value="">Unassigned</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </Select>
                  </Td>
                  <Td>
                    {removed ? (
                      <Badge tone="red">Removed</Badge>
                    ) : (
                      <Select value={m.status} onChange={(e) => setStatus(m, e.target.value as Enrollment["status"])}>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="withdrawn">Withdrawn</option>
                      </Select>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-slate-600">{timeAgo(u.lastLoginAt)}</Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-2">
                      {!removed && u.status === "active" && <ViewAsButton userId={u.id} name={u.name} />}
                      {removed ? (
                        <Button variant="secondary" size="sm" onClick={() => restore(m)}>
                          Restore
                        </Button>
                      ) : (
                        <Button variant="danger" size="sm" onClick={() => setRemoving(u.id)}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty>No one has joined yet. Accept applications or share the direct invite code.</Empty>
        )}
      </div>
    </Card>
  );
}

const emptySession = { title: "", kind: "live" as "live" | "team", startsAt: "", endsAt: "", meetUrl: "", sprint: "" };

function SessionsCard({ cohort, sessions, onChange }: { cohort: Cohort; sessions: ClassSession[]; onChange: () => void }) {
  const [form, setForm] = useState(emptySession);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [links, setLinks] = useState({ meetUrl: "", recordingUrl: "" });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function add(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createSession(cohort.id, {
        title: form.title,
        kind: form.kind,
        startsAt: localInputToIso(form.startsAt),
        endsAt: localInputToIso(form.endsAt),
        meetUrl: form.meetUrl || undefined,
        sprint: form.sprint || undefined,
      });
      setForm(emptySession);
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function saveLinks(s: ClassSession) {
    setError(null);
    try {
      await adminApi.updateSession(s.id, { meetUrl: links.meetUrl, recordingUrl: links.recordingUrl });
      setEditing(null);
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  async function remove(s: ClassSession) {
    if (!window.confirm(`Delete "${s.title}" and its attendance records?`)) return;
    try {
      await adminApi.deleteSession(s.id);
      onChange();
    } catch (err) {
      setError(apiError(err));
    }
  }

  return (
    <Card title="Schedule">
      <div className="space-y-4">
        <ErrorBanner message={error} />
        {sessions.length ? (
          <ul className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <li key={s.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{s.title}</span>
                      <Badge tone={s.kind === "live" ? "blue" : "slate"}>{s.kind}</Badge>
                    </div>
                    <div className="text-slate-600">{fmtDateTime(s.startsAt)}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <Link
                      href={`/admin/sessions/${s.id}/attendance`}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Attendance
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditing(s.id);
                        setLinks({ meetUrl: s.meetUrl ?? "", recordingUrl: s.recordingUrl ?? "" });
                      }}
                    >
                      Links
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(s)}>
                      Delete
                    </Button>
                  </div>
                </div>
                {editing === s.id && (
                  <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
                    <Field label="Meeting link">
                      <Input type="url" value={links.meetUrl} onChange={(e) => setLinks((l) => ({ ...l, meetUrl: e.target.value }))} />
                    </Field>
                    <Field label="Recording link">
                      <Input type="url" value={links.recordingUrl} onChange={(e) => setLinks((l) => ({ ...l, recordingUrl: e.target.value }))} />
                    </Field>
                    <div className="flex gap-2 sm:col-span-2">
                      <Button size="sm" onClick={() => saveLinks(s)}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
                {editing !== s.id && (s.meetUrl || s.recordingUrl) && (
                  <div className="mt-1 flex gap-3 text-xs text-slate-500">
                    {s.meetUrl && <span>Meeting link set</span>}
                    {s.recordingUrl && <span>Recording added</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No sessions scheduled.</Empty>
        )}

        <form onSubmit={add} className="space-y-3 rounded-lg border border-dashed border-slate-300 p-4">
          <div className="text-sm font-medium">Add a session</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <Input required value={form.title} onChange={set("title")} placeholder="Day 2: JavaScript Fundamentals" />
            </Field>
            <Field label="Type">
              <Select value={form.kind} onChange={set("kind")}>
                <option value="live">Live class</option>
                <option value="team">Team session</option>
              </Select>
            </Field>
            <Field label="Starts" hint="In your local time">
              <Input type="datetime-local" required value={form.startsAt} onChange={set("startsAt")} />
            </Field>
            <Field label="Ends">
              <Input type="datetime-local" required value={form.endsAt} onChange={set("endsAt")} />
            </Field>
            <Field label="Meeting link">
              <Input type="url" value={form.meetUrl} onChange={set("meetUrl")} placeholder="https://meet.google.com/…" />
            </Field>
            <Field label="Sprint">
              <Select value={form.sprint} onChange={set("sprint")}>
                <option value="">None</option>
                {cohort.sprints.map((s) => (
                  <option key={s.name}>{s.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Button type="submit">Add session</Button>
        </form>
      </div>
    </Card>
  );
}

export default function AdminCohortPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useAsync(() => adminApi.cohort(id), [id]);

  if (loading && !data) return <PageLoader />;
  if (!data) return <ErrorBanner message={error ?? "Not found"} onRetry={reload} />;
  const { cohort, teams, sessions } = data;

  return (
    <>
      <PageHeader
        title={cohort.name}
        subtitle={cohort.description}
        action={<Badge tone={cohort.status === "active" ? "green" : "slate"}>{cohort.status}</Badge>}
      />
      <div className="space-y-5">
        <ApplicationsCard cohort={cohort} onChange={reload} />
        <div className="grid gap-5 lg:grid-cols-2">
          <InviteCard cohort={cohort} onChange={reload} />
          <TeamsCard cohortId={cohort.id} teams={teams} onChange={reload} />
        </div>
        <QuizzesCard cohortId={cohort.id} />
        <TasksAdminCard cohortId={cohort.id} />
        <AnnounceCard cohortId={cohort.id} />
        <BlogAdminCard cohortId={cohort.id} slug={cohort.slug} />
        <MembersCard cohortId={cohort.id} teams={teams} />
        <SessionsCard cohort={cohort} sessions={sessions} onChange={reload} />
      </div>
    </>
  );
}
