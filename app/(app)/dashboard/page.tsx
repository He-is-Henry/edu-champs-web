"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AgendaCard } from "@/components/AgendaCard";
import { JoinButton } from "@/components/JoinButton";
import { Badge, Button, Card, Empty, ErrorBanner, Input, Notice, PageHeader, PageLoader } from "@/components/ui";
import { authApi } from "@/lib/api/auth";
import { cohortsApi } from "@/lib/api/cohorts";
import { apiError } from "@/lib/api/http";
import type { ClassSession, Enrollment } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function CohortCard({ enrollment }: { enrollment: Enrollment }) {
  const { cohort, team } = enrollment;
  const { user, viewAs } = useAuth();
  const detail = useAsync(() => cohortsApi.get(cohort.id), [cohort.id]);
  const now = Date.now();
  const upcoming: ClassSession | undefined = detail.data?.sessions.find((s) => new Date(s.endsAt).getTime() > now);

  return (
    <Card
      title={cohort.name}
      action={
        <Link href={`/cohorts/${cohort.id}`} className="text-sm font-medium text-teal-700 hover:underline">
          Open
        </Link>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={cohort.status === "active" ? "green" : "slate"}>{cohort.status}</Badge>
        {enrollment.studentId && <Badge tone="blue">ID {enrollment.studentId}</Badge>}
        {team ? <Badge tone="teal">{team.name}</Badge> : <Badge tone="amber">No team yet</Badge>}
        {cohort.startDate && (
          <span className="text-xs text-slate-500">
            {fmtDate(cohort.startDate)} – {fmtDate(cohort.endDate)}
          </span>
        )}
      </div>

      {team?.project && <p className="mt-3 text-sm text-slate-600">Project: {team.project}</p>}

      <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
        {detail.loading ? (
          <span className="text-slate-500">Loading schedule…</span>
        ) : upcoming ? (
          <>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Next session</div>
            <div className="mt-0.5 font-medium">{upcoming.title}</div>
            <div className="text-slate-600">{fmtDateTime(upcoming.startsAt)}</div>
            <div className="mt-2">
              <JoinButton cohortId={cohort.id} session={upcoming} isAdmin={user?.role === "admin" && !viewAs} align="start" />
            </div>
          </>
        ) : (
          <span className="text-slate-500">No upcoming sessions scheduled.</span>
        )}
      </div>

      {detail.data && detail.data.attendance.heldSoFar > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          Attended {detail.data.attendance.attended} of {detail.data.attendance.heldSoFar} sessions so far
        </p>
      )}
    </Card>
  );
}

function JoinCohort({ onJoined }: { onJoined: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const { cohort } = await authApi.join(code);
      setDone(`You joined ${cohort.name}.`);
      setCode("");
      onJoined();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Join another cohort">
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <Input
          required
          placeholder="Invite code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="max-w-xs font-mono uppercase"
        />
        <Button type="submit" loading={busy}>
          Join
        </Button>
      </form>
      <div className="mt-3 space-y-2">
        <ErrorBanner message={error} />
        {done && <Notice>{done}</Notice>}
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, viewAs, reload } = useAuth();
  // Goes through the API (not the auth context) so the admin preview shows the previewed student's cohorts
  const mine = useAsync(() => cohortsApi.mine(), [viewAs?.id]);
  if (!user) return <PageLoader />;
  if (mine.loading && !mine.data) return <PageLoader />;

  const enrollments = mine.data ?? [];
  const active = enrollments.filter((e) => e.cohort.status !== "completed");
  const past = enrollments.filter((e) => e.cohort.status === "completed");
  const name = (viewAs?.name ?? user.name).split(" ")[0];

  return (
    <>
      <PageHeader
        title={viewAs ? `${name}'s dashboard` : `Welcome, ${name}`}
        subtitle="Here's what's happening in your cohorts."
      />
      <ErrorBanner message={mine.error} onRetry={mine.reload} />

      {active.length > 0 && !viewAs && (
        <div className="mb-5">
          <AgendaCard />
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {active.map((e) => (
          <CohortCard key={e.id} enrollment={e} />
        ))}
        {!active.length && (
          <Card>
            <Empty>
              {viewAs
                ? "This student isn't in an active cohort."
                : "You're not in an active cohort yet. Apply to an open cohort, or use an invite code below."}
            </Empty>
            {!viewAs && (
              <div className="mt-3 text-center">
                <Link href="/apply" className="text-sm font-medium text-teal-700 hover:underline">
                  See open cohorts
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>

      {!!past.length && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Past cohorts</h2>
          <div className="flex flex-wrap gap-2">
            {past.map((e) => (
              <Link key={e.id} href={`/cohorts/${e.cohort.id}`}>
                <Badge tone="slate">{e.cohort.name}</Badge>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!viewAs && (
        <div className="mt-8 max-w-xl">
          <JoinCohort
            onJoined={() => {
              mine.reload();
              reload();
            }}
          />
        </div>
      )}
    </>
  );
}
