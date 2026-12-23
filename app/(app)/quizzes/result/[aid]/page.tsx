"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Card, ErrorBanner, Notice, PageHeader, PageLoader } from "@/components/ui";
import { quizzesApi } from "@/lib/api/quizzes";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function QuizResultPage() {
  const { aid } = useParams<{ aid: string }>();
  const { data, loading, error, reload } = useAsync(() => quizzesApi.result(aid), [aid]);
  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Result not found"} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title={data.title}
        subtitle={`Attempt ${data.attemptNo} · submitted ${fmtDateTime(data.submittedAt)}`}
        action={
          <Link href="/dashboard" className="text-sm text-teal-700 hover:underline">
            Back
          </Link>
        }
      />
      <div className="space-y-4">
        <Card>
          <p className="text-3xl font-semibold text-slate-900">
            {data.score}
            <span className="text-base font-normal text-slate-500"> / {data.total}</span>
          </p>
          {data.timedOut && <p className="mt-2 text-xs text-amber-700">This attempt was submitted after the time limit.</p>}
        </Card>

        {!data.answersVisible && (
          <Notice tone="amber">
            {data.answersVisibleAt
              ? `Correct answers will be shown after the quiz closes (${fmtDateTime(data.answersVisibleAt)}).`
              : "Correct answers are not shown for this quiz."}
          </Notice>
        )}

        {data.review?.map((q, i) => {
          const right = q.yourAnswer === q.correctIndex;
          return (
            <Card key={q.id}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-900">
                  {i + 1}. {q.question}
                </p>
                <Badge tone={right ? "green" : "red"}>{q.yourAnswer === null ? "Skipped" : right ? "Correct" : "Wrong"}</Badge>
              </div>
              <ul className="space-y-1.5">
                {q.options.map((o, k) => (
                  <li
                    key={k}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${
                      k === q.correctIndex
                        ? "border-emerald-400 bg-emerald-50"
                        : k === q.yourAnswer
                          ? "border-red-300 bg-red-50"
                          : "border-slate-200"
                    }`}
                  >
                    {o}
                    {k === q.correctIndex && <span className="ml-2 text-xs text-emerald-700">correct answer</span>}
                    {k === q.yourAnswer && k !== q.correctIndex && <span className="ml-2 text-xs text-red-700">your answer</span>}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="mt-3 text-xs text-slate-600">{q.explanation}</p>}
            </Card>
          );
        })}
      </div>
    </>
  );
}
