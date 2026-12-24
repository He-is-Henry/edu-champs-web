"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fromQuiz, QuizEditor, toPayload, type QuizFormValue } from "@/components/admin/QuizEditor";
import { Badge, Card, Empty, ErrorBanner, Notice, PageHeader, PageLoader, Table, Td, Button } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { adminQuizzesApi } from "@/lib/api/quizzes";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function Results({ id }: { id: string }) {
  const { data, loading, error, reload } = useAsync(() => adminQuizzesApi.results(id), [id]);
  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error} onRetry={reload} />;
  const { summary, items, quiz } = data;
  return (
    <Card
      title="Results"
      action={
        <span className="text-xs text-slate-500">
          {summary.taken} of {summary.students} taken
          {summary.averageScore !== null && ` · average ${summary.averageScore.toFixed(1)} / ${quiz.total}`}
        </span>
      }
    >
      {items.length === 0 ? (
        <Empty>No members in this cohort yet.</Empty>
      ) : (
        <Table head={["Student", "ID", "Best", "Attempts", "Last submitted"]}>
          {items.map((r) => (
            <tr key={r.user.id}>
              <Td>
                <div className="font-medium text-slate-900">{r.user.name}</div>
                <div className="text-xs text-slate-500">{r.user.email}</div>
              </Td>
              <Td>{r.studentId ?? "-"}</Td>
              <Td>
                {r.bestScore === null ? (
                  r.inProgress ? <Badge tone="amber">In progress</Badge> : <span className="text-slate-400">Not taken</span>
                ) : (
                  <>
                    {r.bestScore} / {r.total} {r.timedOut && <Badge tone="amber">Over time</Badge>}
                  </>
                )}
              </Td>
              <Td>{r.attempts}</Td>
              <Td>{r.lastSubmittedAt ? fmtDateTime(r.lastSubmittedAt) : "-"}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

export default function AdminQuizPage() {
  const { qid } = useParams<{ qid: string }>();
  const router = useRouter();
  const { data: quiz, loading, error, reload } = useAsync(() => adminQuizzesApi.get(qid), [qid]);
  const [value, setValue] = useState<QuizFormValue | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (quiz) setValue(fromQuiz(quiz));
  }, [quiz]);

  if (loading && !quiz) return <PageLoader />;
  if (error || !quiz || !value) return <ErrorBanner message={error ?? "Quiz not found"} onRetry={reload} />;
  const locked = quiz.attempts > 0;

  async function save() {
    if (!value) return;
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      await adminQuizzesApi.update(qid, toPayload(value, !locked));
      await reload();
      setSaved(true);
    } catch (err) {
      setSaveError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this quiz? This cannot be undone.")) return;
    try {
      await adminQuizzesApi.remove(qid);
      router.push(`/admin/cohorts/${quiz!.cohort}`);
    } catch (err) {
      setSaveError(apiError(err));
    }
  }

  return (
    <>
      <PageHeader
        title={quiz.title}
        subtitle={
          <Link href={`/admin/cohorts/${quiz.cohort}`} className="text-teal-700 hover:underline">
            Back to cohort
          </Link>
        }
        action={
          <div className="flex items-center gap-2">
            <Badge tone={quiz.published ? "green" : "slate"}>{quiz.published ? "Published" : "Draft"}</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                try {
                  await adminQuizzesApi.update(qid, { published: !quiz.published });
                  await reload();
                } catch (err) {
                  setSaveError(apiError(err));
                }
              }}
            >
              {quiz.published ? "Unpublish" : "Publish"}
            </Button>
            {!locked && (
              <Button variant="danger" size="sm" onClick={remove}>
                Delete
              </Button>
            )}
          </div>
        }
      />
      <div className="space-y-5">
        {saved && <Notice>Saved.</Notice>}
        <Results id={qid} />
        <QuizEditor value={value} onChange={setValue} onSubmit={save} submitLabel="Save changes" saving={saving} error={saveError} locked={locked} />
      </div>
    </>
  );
}
