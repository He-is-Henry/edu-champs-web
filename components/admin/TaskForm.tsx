"use client";

import { useState, type FormEvent } from "react";
import { Button, ErrorBanner, Field, Input, Select, Textarea } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import type { AdminTask, TaskKind, TaskMode } from "@/lib/api/types";
import { isoToLocalInput, localInputToIso } from "@/lib/format";

export interface TaskFormValue {
  kind: TaskKind;
  title: string;
  description: string;
  isFinal: boolean;
  mode: TaskMode;
  dueAt: string; // datetime-local
  published: boolean;
}

export const emptyTask = (): TaskFormValue => ({ kind: "assignment", title: "", description: "", isFinal: false, mode: "individual", dueAt: "", published: false });

export const fromTask = (t: AdminTask): TaskFormValue => ({
  kind: t.kind,
  title: t.title,
  description: t.description ?? "",
  isFinal: t.isFinal,
  mode: t.mode,
  dueAt: isoToLocalInput(t.dueAt),
  published: t.published,
});

/** Same body for create and update. An empty deadline becomes null so the server clears it. */
export const taskPayload = (v: TaskFormValue) => ({
  title: v.title.trim(),
  description: v.description.trim(),
  isFinal: v.kind === "project" && v.isFinal,
  mode: v.kind === "assignment" ? ("individual" as const) : v.mode,
  dueAt: v.dueAt ? localInputToIso(v.dueAt) : null,
  published: v.published,
});

/**
 * Create or edit a task. `lockKind` is set when editing: the type can't change after creation.
 * `lockMode` is set once work has been handed in.
 */
export function TaskEditor({
  initial,
  submitLabel,
  lockKind = false,
  lockMode = false,
  onSubmit,
}: {
  initial: TaskFormValue;
  submitLabel: string;
  lockKind?: boolean;
  lockMode?: boolean;
  onSubmit: (v: TaskFormValue) => Promise<void>;
}) {
  const [v, setV] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof TaskFormValue>(k: K, val: TaskFormValue[K]) => setV((x) => ({ ...x, [k]: val }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(v);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Type">
          <Select
            value={v.kind}
            disabled={lockKind}
            onChange={(e) => {
              const kind = e.target.value as TaskKind;
              setV((x) => ({ ...x, kind, mode: kind === "assignment" ? "individual" : "team", isFinal: false }));
            }}
          >
            <option value="assignment">Assignment (individual)</option>
            <option value="project">Project</option>
          </Select>
        </Field>
        <Field label="Title">
          <Input required value={v.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        {v.kind === "project" && (
          <>
            <Field label="Done by" hint="Individual: every person hands in their own">
              <Select value={v.mode} disabled={lockMode} onChange={(e) => set("mode", e.target.value as TaskMode)}>
                <option value="team">Teams (one per team)</option>
                <option value="individual">Individuals</option>
              </Select>
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
              <input type="checkbox" checked={v.isFinal} onChange={(e) => set("isFinal", e.target.checked)} />
              This is a final project
            </label>
          </>
        )}
        <Field label="Deadline (optional)" hint="Your own timezone. Hand-in locks after it.">
          <Input type="datetime-local" value={v.dueAt} onChange={(e) => set("dueAt", e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
          <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} />
          Published (students see it and are notified)
        </label>
      </div>
      <Field label="Instructions (optional)">
        <Textarea rows={4} value={v.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <ErrorBanner message={error} />
      <Button type="submit" loading={saving}>
        {submitLabel}
      </Button>
    </form>
  );
}
