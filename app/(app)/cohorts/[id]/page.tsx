"use client";

import { CertificateCard, GradesCard, TasksCard } from "@/components/ProjectCards";
import { QuizzesCard } from "@/components/QuizzesCard";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Card, Empty, ErrorBanner, PageHeader, PageLoader } from "@/components/ui";
import { Avatar } from "@/components/Avatar";
import { JoinButton } from "@/components/JoinButton";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cohortsApi } from "@/lib/api/cohorts";
import type { AttendanceStatus, ClassSession } from "@/lib/api/types";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

const attendanceTone: Record<AttendanceStatus, "green" | "amber" | "red" | "slate"> = {
  present: "green",
  late: "amber",
  absent: "red",
  excused: "slate",
};

function SessionRow({ s, past, cohortId }: { s: ClassSession; past: boolean; cohortId: string }) {
  const { user, viewAs } = useAuth();
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{s.title}</span>
          <Badge tone={s.kind === "live" ? "blue" : "slate"}>{s.kind === "live" ? "Live class" : "Team session"}</Badge>
        </div>
        <div className="mt-0.5 text-sm text-slate-600">{fmtDateTime(s.startsAt)}</div>
        {s.notes && <p className="mt-1 text-sm text-slate-500">{s.notes}</p>}
      </div>
      <div className="flex items-center gap-3 text-sm">
        {past && s.myAttendance && <Badge tone={attendanceTone[s.myAttendance]}>{s.myAttendance}</Badge>}
        {s.recordingUrl && (
          <a href={s.recordingUrl} target="_blank" rel="noreferrer" className="font-medium text-teal-700 hover:underline">
            Recording
          </a>
        )}
        {!past && <JoinButton cohortId={cohortId} session={s} isAdmin={user?.role === "admin" && !viewAs} />}
      </div>
    </li>
  );
}

function MembersCard({ cohortId }: { cohortId: string }) {
  const { data, loading, error } = useAsync(() => cohortsApi.members(cohortId), [cohortId]);
  return (
    <Card title={`People${data ? ` (${data.length})` : ""}`}>
      <ErrorBanner message={error} />
      {loading && !data ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : data?.length ? (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((m) => (
            <li key={m.id}>
              <Link
                href={m.isMe ? "/profile" : `/members/${m.id}`}
                className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5 hover:border-teal-300 hover:bg-teal-50/40"
              >
                <Avatar name={m.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {m.name}
                    {m.isMe && <span className="ml-1 text-xs font-normal text-slate-500">(you)</span>}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {[m.country, m.team?.name].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No one else has joined yet.</Empty>
      )}
    </Card>
  );
}

export default function CohortPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useAsync(() => cohortsApi.get(id), [id]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Cohort not found"} onRetry={reload} />;

  const { cohort, team, teammates, sessions, attendance } = data;
  const now = Date.now();
  const upcoming = sessions.filter((s) => new Date(s.endsAt).getTime() >= now);
  const past = sessions.filter((s) => new Date(s.endsAt).getTime() < now).reverse();

  return (
    <>
      <PageHeader
        title={cohort.name}
        subtitle={cohort.description}
        action={
          <div className="flex items-center gap-3">
            <Link href={`/blog/${cohort.slug}`} className="text-sm font-medium text-teal-700 hover:underline">
              Cohort blog
            </Link>
            <Badge tone={cohort.status === "active" ? "green" : "slate"}>{cohort.status}</Badge>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <CertificateCard cohortId={data.cohort.id} />
          <GradesCard cohortId={data.cohort.id} />
          <TasksCard cohortId={data.cohort.id} />
          <QuizzesCard cohortId={data.cohort.id} />
          <Card title="Upcoming sessions">
            {upcoming.length ? (
              <ul className="divide-y divide-slate-100">
                {upcoming.map((s) => (
                  <SessionRow key={s.id} s={s} past={false} cohortId={data.cohort.id} />
                ))}
              </ul>
            ) : (
              <Empty>Nothing scheduled right now.</Empty>
            )}
          </Card>
          <Card title="Past sessions">
            {past.length ? (
              <ul className="divide-y divide-slate-100">
                {past.map((s) => (
                  <SessionRow key={s.id} s={s} past cohortId={data.cohort.id} />
                ))}
              </ul>
            ) : (
              <Empty>No sessions held yet.</Empty>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Your team">
            {team ? (
              <>
                <div className="font-medium">{team.name}</div>
                {team.project && <div className="text-sm text-slate-600">{team.project}</div>}
                <ul className="mt-3 space-y-1 text-sm">
                  {teammates.map((m) => (
                    <li key={m.id} className="flex justify-between">
                      <span>{m.name}</span>
                      <span className="text-slate-500">{m.country}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Empty>You haven&apos;t been placed in a team yet.</Empty>
            )}
          </Card>

          <Card title="Attendance">
            <div className="text-3xl font-semibold">
              {attendance.attended}
              <span className="text-base font-normal text-slate-500"> / {attendance.heldSoFar} sessions</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{attendance.total} sessions planned in total</p>
          </Card>

          {!!cohort.sprints?.length && (
            <Card title="Sprints">
              <ul className="space-y-2 text-sm">
                {cohort.sprints.map((sp) => (
                  <li key={sp.name}>
                    <div className="font-medium">{sp.name}</div>
                    <div className="text-slate-500">
                      {fmtDate(sp.startsAt)} – {fmtDate(sp.endsAt)}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-5">
        <MembersCard cohortId={cohort.id} />
      </div>

      <Link href="/dashboard" className="mt-6 inline-block text-sm text-slate-600 hover:underline">
        ← Back to dashboard
      </Link>
    </>
  );
}
