"use client";

import Link from "next/link";
import { Badge, Card, Empty, ErrorBanner, PageLoader } from "@/components/ui";
import { quizzesApi } from "@/lib/api/quizzes";
import type { StudentQuizItem } from "@/lib/api/types";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function Row({ q }: { q: StudentQuizItem }) {
  const left = q.attemptsAllowed - q.attemptsUsed;
  const canStart = q.availability === "open" && (q.inProgress || left > 0);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{q.title}</p>
        <p className="text-xs text-slate-500">
          {q.questions} questions
          {q.timeLimitMinutes ? ` · ${q.timeLimitMinutes} min` : ""}
          {q.availability === "upcoming" && q.opensAt ? ` · opens ${fmtDateTime(q.opensAt)}` : ""}
          {q.availability !== "upcoming" && q.closesAt ? ` · ${q.availability === "closed" ? "closed" : "closes"} ${fmtDateTime(q.closesAt)}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {q.best && (
          <Badge tone="teal">
            Best {q.best.score} / {q.best.total}
          </Badge>
        )}
        {q.lastAttemptId && (
          <Link href={`/quizzes/result/${q.lastAttemptId}`} className="text-xs text-teal-700 hover:underline">
            View result
          </Link>
        )}
        {canStart ? (
          <Link
            href={`/quizzes/${q.id}`}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
          >
            {q.inProgress ? "Continue" : q.attemptsUsed ? "Try again" : "Start"}
          </Link>
        ) : q.availability === "upcoming" ? (
          <Badge>Not open yet</Badge>
        ) : q.availability === "closed" ? (
          <Badge>Closed</Badge>
        ) : (
          <Badge>No attempts left</Badge>
        )}
      </div>
    </li>
  );
}

export function QuizzesCard({ cohortId }: { cohortId: string }) {
  const { data, loading, error, reload } = useAsync(() => quizzesApi.list(cohortId), [cohortId]);
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  // Nothing published yet: stay out of the way
  if (!data?.length) return null;
  return (
    <Card title="Quizzes">
      <ul className="divide-y divide-slate-100">{data.map((q) => <Row key={q.id} q={q} />)}</ul>
    </Card>
  );
}
