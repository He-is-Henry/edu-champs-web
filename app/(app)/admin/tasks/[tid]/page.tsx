"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { SubmissionRow } from "@/components/admin/SubmissionReview";
import { fromTask, TaskEditor, taskPayload } from "@/components/admin/TaskForm";
import { taskLabel } from "@/components/ProjectCards";
import { Badge, Button, Card, Empty, ErrorBanner, Notice, PageHeader, PageLoader } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { adminProjectsApi } from "@/lib/api/projects";
import { useAsync } from "@/lib/hooks";

export default function AdminTaskPage() {
  const { tid } = useParams<{ tid: string }>();
  const router = useRouter();
  const { data, loading, error, reload } = useAsync(() => adminProjectsApi.taskSubmissions(tid), [tid]);
  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Not found"} onRetry={reload} />;
  const { task, items, missing } = data;

  async function remove() {
    if (!window.confirm("Delete this? This cannot be undone.")) return;
    try {
      await adminProjectsApi.deleteTask(tid);
      router.push(`/admin/cohorts/${task.cohort}`);
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  return (
    <>
      <PageHeader
        title={task.title}
        subtitle={
          <Link href={`/admin/cohorts/${task.cohort}`} className="text-teal-700 hover:underline">
            Back to cohort
          </Link>
        }
        action={
          <div className="flex items-center gap-2">
            <Badge tone={task.isFinal ? "teal" : "slate"}>{taskLabel(task)}</Badge>
            {items.length === 0 && (
              <Button variant="danger" size="sm" onClick={remove}>
                Delete
              </Button>
            )}
          </div>
        }
      />
      <div className="space-y-5">
        <ErrorBanner message={actionError} />
        <Card title={`Handed in (${items.length})`}>
          {items.length === 0 ? (
            <Empty>Nothing handed in yet.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((s) => (
                <SubmissionRow key={s.id} s={s} onError={setActionError} onChange={() => void reload()} />
              ))}
            </ul>
          )}
          {missing.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">Not handed in yet ({missing.length})</p>
              <ul className="mt-1 list-disc pl-5">
                {missing.map((m, i) => (
                  <li key={i}>
                    {m.name ? `${m.name}: ` : ""}
                    {m.members.join(", ")}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
        <Card title="Settings">
          {saved && <Notice>Saved.</Notice>}
          <TaskEditor
            initial={fromTask(task)}
            submitLabel="Save changes"
            lockKind
            lockMode={items.length > 0}
            onSubmit={async (v) => {
              setSaved(false);
              await adminProjectsApi.updateTask(tid, taskPayload(v));
              await reload();
              setSaved(true);
            }}
          />
        </Card>
      </div>
    </>
  );
}
