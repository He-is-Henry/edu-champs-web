"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Badge, Button, Card, ErrorBanner, Field, Input, Notice, PageLoader, Textarea } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { projectsApi } from "@/lib/api/projects";
import type { GradePart, MyTaskStatus, ProjectInput, ReviewStatus, TaskKind } from "@/lib/api/types";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

const reviewTone: Record<ReviewStatus, "amber" | "green" | "red"> = { pending: "amber", approved: "green", changes_requested: "red" };
const reviewLabel: Record<ReviewStatus, string> = { pending: "Waiting for review", approved: "Approved", changes_requested: "Changes requested" };

const blank: ProjectInput = { title: "", summary: "", repoUrl: "", liveUrl: "", videoUrl: "", slidesUrl: "" };

export function taskLabel(t: { kind: TaskKind; isFinal: boolean }) {
  return t.kind === "assignment" ? "Assignment" : t.isFinal ? "Final project" : "Project";
}

/** The hand-in form for one task. Projects ask for a title, description and code link; assignments for an answer or a link. */
function TaskForm({ cohortId, taskId, onSaved }: { cohortId: string; taskId: string; onSaved: () => void }) {
  const { data, loading, error, reload } = useAsync(() => projectsApi.submission(cohortId, taskId), [cohortId, taskId]);
  const [form, setForm] = useState<ProjectInput>(blank);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = data?.submission;
    setForm(s ? { title: s.title, summary: s.summary, repoUrl: s.repoUrl, liveUrl: s.liveUrl ?? "", videoUrl: s.videoUrl ?? "", slidesUrl: s.slidesUrl ?? "" } : blank);
    setEditing(!data?.submission);
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error} onRetry={reload} />;
  const { submission: sub, task } = data;
  const isProject = task.kind === "project";
  const set = (k: keyof ProjectInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      await projectsApi.saveSubmission(cohortId, taskId, form);
      await reload();
      onSaved();
      setSaved(true);
    } catch (err) {
      setSaveError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 border-t border-slate-100 pt-4">
      {task.description && <p className="whitespace-pre-line text-sm text-slate-600">{task.description}</p>}
      {sub?.feedback && (
        <Notice tone={sub.reviewStatus === "approved" ? "green" : "amber"}>
          <span className="font-medium">Feedback:</span> {sub.feedback}
        </Notice>
      )}
      {data.lockedReason && <p className="text-sm text-slate-600">{data.lockedReason}</p>}

      {sub && !editing ? (
        <div className="space-y-2 text-sm">
          {isProject && <p className="text-base font-semibold text-slate-900">{sub.title}</p>}
          {sub.summary && <p className="whitespace-pre-line text-slate-700">{sub.summary}</p>}
          <ul className="space-y-1 text-teal-700">
            {[["Link", sub.repoUrl], ["Live site", sub.liveUrl], ["Demo video", sub.videoUrl], ["Slides", sub.slidesUrl]].map(
              ([label, href]) =>
                href && (
                  <li key={label}>
                    <span className="mr-2 text-slate-500">{label}:</span>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="break-all hover:underline">
                      {href}
                    </a>
                  </li>
                ),
            )}
          </ul>
          {data.canEdit && (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
        </div>
      ) : data.canEdit ? (
        <form onSubmit={save} className="space-y-3">
          {data.owner === "team" && <p className="text-xs text-slate-500">One for the whole team{data.teamName ? ` (${data.teamName})` : ""}. Anyone on the team can edit it.</p>}
          {isProject ? (
            <>
              <Field label="Project title">
                <Input required value={form.title ?? ""} onChange={set("title")} />
              </Field>
              <Field label="What does it do?" hint="A few sentences. This is what reviewers read first.">
                <Textarea required rows={4} value={form.summary ?? ""} onChange={set("summary")} />
              </Field>
              <Field label="Code repository link">
                <Input required type="url" placeholder="https://github.com/..." value={form.repoUrl ?? ""} onChange={set("repoUrl")} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Live site (optional)">
                  <Input type="url" value={form.liveUrl ?? ""} onChange={set("liveUrl")} />
                </Field>
                <Field label="Demo video (optional)">
                  <Input type="url" value={form.videoUrl ?? ""} onChange={set("videoUrl")} />
                </Field>
                <Field label="Presentation slides (optional)">
                  <Input type="url" value={form.slidesUrl ?? ""} onChange={set("slidesUrl")} />
                </Field>
              </div>
            </>
          ) : (
            <>
              <Field label="Your answer" hint="Write it here, or add a link below, or both.">
                <Textarea rows={5} value={form.summary ?? ""} onChange={set("summary")} />
              </Field>
              <Field label="Link to your work (optional)" hint="A Google Doc, a folder, a repository">
                <Input type="url" value={form.repoUrl ?? ""} onChange={set("repoUrl")} />
              </Field>
            </>
          )}
          <ErrorBanner message={saveError} />
          {saved && <Notice>Saved.</Notice>}
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              {sub ? "Save changes" : "Submit"}
            </Button>
            {sub && (
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      ) : (
        !sub && <p className="text-sm text-slate-600">Nothing was submitted.</p>
      )}
    </div>
  );
}

const statusBadge = (s: MyTaskStatus) =>
  s === "not_submitted" ? <Badge tone="slate">Not submitted</Badge> : <Badge tone={reviewTone[s]}>{reviewLabel[s]}</Badge>;

/** Projects, final projects and assignments for this cohort, each handed in right where it is listed. */
export function TasksCard({ cohortId }: { cohortId: string }) {
  const { data, loading, error, reload } = useAsync(() => projectsApi.tasks(cohortId), [cohortId]);
  const [open, setOpen] = useState<string | null>(null);
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  if (!data?.length) return null;
  const now = Date.now();

  return (
    <Card title="Assignments and projects">
      <ul className="divide-y divide-slate-100">
        {data.map((t) => {
          const overdue = t.dueAt && new Date(t.dueAt).getTime() < now;
          return (
            <li key={t.id} className="space-y-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                    {t.title}
                    <Badge tone={t.isFinal ? "teal" : "slate"}>{taskLabel(t)}</Badge>
                    {t.mode === "team" && <Badge tone="blue">Team</Badge>}
                  </p>
                  {t.dueAt && (
                    <p className={`text-xs ${overdue && t.status === "not_submitted" ? "text-red-600" : "text-slate-500"}`}>
                      {overdue ? "Was due" : "Due"} {fmtDateTime(t.dueAt)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {statusBadge(t.status)}
                  <Button size="sm" variant={open === t.id ? "ghost" : "secondary"} onClick={() => setOpen(open === t.id ? null : t.id)}>
                    {open === t.id ? "Close" : t.status === "not_submitted" && t.canEdit ? "Hand in" : "Open"}
                  </Button>
                </div>
              </div>
              {open === t.id && <TaskForm cohortId={cohortId} taskId={t.id} onSaved={reload} />}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const PART_LABEL: Record<GradePart, string> = {
  research: "Research",
  quizzes: "Quizzes",
  collaboration: "Collaboration",
  functionality: "Functionality",
  ui: "UI",
  presentation: "Presentation",
};

/** Hidden entirely until an admin releases grades. */
export function GradesCard({ cohortId }: { cohortId: string }) {
  const { data, error, reload } = useAsync(() => projectsApi.grades(cohortId), [cohortId]);
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  if (!data?.released || !data.scores || !data.max) return null;
  const { scores, max } = data;
  return (
    <Card title="Your grade" action={!data.complete && <Badge tone="amber">Some parts not marked yet</Badge>}>
      <p className="text-3xl font-semibold text-slate-900">
        {data.total}
        <span className="text-base font-normal text-slate-500"> / 100</span>
      </p>
      <dl className="mt-4 grid gap-2 sm:grid-cols-2">
        {(Object.keys(PART_LABEL) as GradePart[]).map((k) => (
          <div key={k} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <dt className="text-slate-600">{PART_LABEL[k]}</dt>
            <dd className="font-medium text-slate-900">
              {scores[k] ?? "-"} <span className="font-normal text-slate-400">/ {max[k]}</span>
            </dd>
          </div>
        ))}
      </dl>
      {data.comment && <p className="mt-4 text-sm text-slate-700">{data.comment}</p>}
    </Card>
  );
}

export function CertificateCard({ cohortId }: { cohortId: string }) {
  const { data } = useAsync(() => projectsApi.certificate(cohortId), [cohortId]);
  if (!data) return null;
  return (
    <Card title="Your certificate">
      <p className="text-sm text-slate-700">Congratulations, your certificate of completion is ready.</p>
      <p className="mt-1 font-mono text-xs text-slate-500">{data.code}</p>
      <Link
        href={`/certificates/${data.code}`}
        className="mt-3 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
      >
        View and print
      </Link>
    </Card>
  );
}
