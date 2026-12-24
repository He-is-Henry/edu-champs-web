"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { taskLabel } from "@/components/ProjectCards";
import { Badge, Button, Card, Empty, ErrorBanner, Field, Input, Notice, PageLoader, Textarea } from "@/components/ui";
import { adminNotificationsApi } from "@/lib/api/notifications";
import { adminBlogApi, adminProjectsApi } from "@/lib/api/projects";
import { apiError } from "@/lib/api/http";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";
import { emptyTask, TaskEditor, taskPayload } from "./TaskForm";

/** Assignments, projects and final projects for a cohort. */
export function TasksAdminCard({ cohortId }: { cohortId: string }) {
  const { data, loading, error, reload } = useAsync(() => adminProjectsApi.tasks(cohortId), [cohortId]);
  const [adding, setAdding] = useState(false);

  return (
    <Card
      title="Assignments and projects"
      action={
        <div className="flex items-center gap-3">
          <Link href={`/admin/cohorts/${cohortId}/grades`} className="text-sm font-medium text-teal-700 hover:underline">
            Grades and certificates
          </Link>
          <Button size="sm" onClick={() => setAdding((a) => !a)}>
            {adding ? "Cancel" : "New"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {adding && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <TaskEditor
              initial={emptyTask()}
              submitLabel="Create"
              onSubmit={async (v) => {
                await adminProjectsApi.createTask(cohortId, { kind: v.kind, ...taskPayload(v) });
                setAdding(false);
                await reload();
              }}
            />
          </div>
        )}
        <ErrorBanner message={error} onRetry={reload} />
        {loading && !data ? (
          <PageLoader />
        ) : !data?.length ? (
          <Empty>Nothing yet. Create an assignment, a project, or a final project.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link href={`/admin/tasks/${t.id}`} className="font-medium text-teal-700 hover:underline">
                    {t.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {t.dueAt ? `Due ${fmtDateTime(t.dueAt)}` : "No deadline"} · {t.submitted ?? 0} of {t.expected ?? 0} handed in
                    {t.mode === "team" ? " (teams)" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={t.isFinal ? "teal" : "slate"}>{taskLabel(t)}</Badge>
                  <Badge tone={t.published ? "green" : "slate"}>{t.published ? "Published" : "Draft"}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/** A message that lands in every member's notification inbox (and as a push on devices that allowed it). */
export function AnnounceCard({ cohortId }: { cohortId: string }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!window.confirm("Send this to everyone in the cohort now?")) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const r = await adminNotificationsApi.announce(cohortId, { title, body });
      setDone(`Sent to ${r.sent} of ${r.members} members${r.sent < r.members ? " (the rest switched announcements off)" : ""}.`);
      setTitle("");
      setBody("");
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Send a message to the cohort">
      <form onSubmit={send} className="space-y-3">
        <Field label="Title">
          <Input required minLength={3} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tonight's class moved to 8pm" />
        </Field>
        <Field label="Details (optional)">
          <Textarea rows={2} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        <ErrorBanner message={error} />
        {done && <Notice>{done}</Notice>}
        <Button type="submit" loading={busy}>
          Send
        </Button>
      </form>
    </Card>
  );
}

export function BlogAdminCard({ cohortId, slug }: { cohortId: string; slug: string }) {
  const { data, loading, error, reload } = useAsync(() => adminBlogApi.list(cohortId), [cohortId]);
  return (
    <Card
      title="Blog"
      action={
        <div className="flex items-center gap-3">
          <Link href={`/blog/${slug}`} target="_blank" className="text-sm text-teal-700 hover:underline">
            View blog
          </Link>
          <Link href={`/admin/cohorts/${cohortId}/posts/new`}>
            <Button size="sm">New post</Button>
          </Link>
        </div>
      }
    >
      <ErrorBanner message={error} onRetry={reload} />
      {loading && !data ? (
        <PageLoader />
      ) : !data?.length ? (
        <Empty>No posts yet. Posts are public once published.</Empty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2">
              <Link href={`/admin/posts/${p.id}`} className="font-medium text-teal-700 hover:underline">
                {p.title}
              </Link>
              <Badge tone={p.published ? "green" : "slate"}>{p.published ? "Published" : "Draft"}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
