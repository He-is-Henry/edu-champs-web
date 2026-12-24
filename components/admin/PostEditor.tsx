"use client";

import { useState, type FormEvent } from "react";
import { Markdown } from "@/components/Markdown";
import { Button, Card, ErrorBanner, Field, Input, Textarea } from "@/components/ui";
import { apiError } from "@/lib/api/http";

export interface PostFormValue {
  title: string;
  body: string;
  published: boolean;
}

export function PostEditor({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: PostFormValue;
  submitLabel: string;
  onSubmit: (v: PostFormValue) => Promise<void>;
}) {
  const [v, setV] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <form onSubmit={submit} className="space-y-4">
      <Card>
        <div className="space-y-4">
          <Field label="Title">
            <Input required minLength={3} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </Field>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Post (Markdown)</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
                {preview ? "Edit" : "Preview"}
              </Button>
            </div>
            {preview ? (
              <div className="min-h-48 rounded-lg border border-slate-200 p-4">
                <Markdown>{v.body || "*Nothing to preview yet.*"}</Markdown>
              </div>
            ) : (
              <Textarea
                required
                rows={16}
                className="font-mono text-sm"
                value={v.body}
                onChange={(e) => setV({ ...v, body: e.target.value })}
                placeholder={"# A heading\n\nWrite in **Markdown**. Links, lists and code blocks work."}
              />
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={v.published} onChange={(e) => setV({ ...v, published: e.target.checked })} />
            Published (visible to anyone with the link)
          </label>
        </div>
      </Card>
      <ErrorBanner message={error} />
      <Button type="submit" loading={saving}>
        {submitLabel}
      </Button>
    </form>
  );
}
