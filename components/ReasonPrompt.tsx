"use client";

import { useState, type FormEvent } from "react";
import { apiError } from "@/lib/api/http";
import { Button, ErrorBanner, Textarea } from "./ui";

/** Inline form that asks an admin for a reason before a serious action (suspend, remove). */
export function ReasonPrompt({
  title,
  confirmLabel,
  placeholder = "Why is this being done? Saved with the record.",
  optional = false,
  onSubmit,
  onCancel,
}: {
  title: string;
  confirmLabel: string;
  placeholder?: string;
  /** When true the reason may be left empty. */
  optional?: boolean;
  onSubmit: (reason: string) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = optional || reason.trim().length >= 3;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(reason.trim());
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-lg border border-red-200 bg-red-50/50 p-3">
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <ErrorBanner message={error} />
      <Textarea required={!optional} autoFocus rows={2} maxLength={500} value={reason} placeholder={placeholder} onChange={(e) => setReason(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" size="sm" loading={busy} disabled={!valid}>
          {confirmLabel}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
