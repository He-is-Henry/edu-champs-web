"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, Empty, ErrorBanner, Input, Notice, PageLoader, Textarea } from "@/components/ui";
import { adminProjectsApi } from "@/lib/api/projects";
import { apiError } from "@/lib/api/http";
import type { AdminSubmission, Cohort, ReviewStatus } from "@/lib/api/types";
import { fmtDateTime, isoToLocalInput, localInputToIso } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

const tone: Record<ReviewStatus, "amber" | "green" | "red"> = { pending: "amber", approved: "green", changes_requested: "red" };
const label: Record<ReviewStatus, string> = { pending: "Pending", approved: "Approved", changes_requested: "Changes requested" };

function Row({ s, onChange, onError }: { s: AdminSubmission; onChange: () => void; onError: (m: string | null) => void }) {
  const [feedback, setFeedback] = useState(s.feedback ?? "");
  const [busy, setBusy] = useState(false);

  async function act(body: Parameters<typeof adminProjectsApi.review>[1]) {
    setBusy(true);
    onError(null);
    try {
      await adminProjectsApi.review(s.id, body);
      onChange();
    } catch (err) {
      onError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="space-y-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">{s.title}</p>
          <p className="text-xs text-slate-500">
            {s.teamName ?? "Individual"} · {s.members.join(", ")} · updated {fmtDateTime(s.updatedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {s.featured && <Badge tone="teal">Featured</Badge>}
          <Badge tone={tone[s.reviewStatus]}>{label[s.reviewStatus]}</Badge>
        </div>
      </div>
      <p className="whitespace-pre-line text-sm text-slate-700">{s.summary}</p>
      <p className="space-x-3 text-xs text-teal-700">
        {[["Code", s.repoUrl], ["Live", s.liveUrl], ["Video", s.videoUrl], ["Slides", s.slidesUrl]].map(
          ([l, h]) =>
            h && (
              <a key={l} href={h} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {l}
              </a>
            ),
        )}
      </p>
      <Textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the team (optional)" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" loading={busy} onClick={() => act({ reviewStatus: "approved", feedback })}>
          Approve
        </Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => act({ reviewStatus: "changes_requested", feedback })}>
          Request changes
        </Button>
        <Button size="sm" variant="ghost" disabled={busy || feedback === (s.feedback ?? "")} onClick={() => act({ feedback })}>
          Save feedback only
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy || (s.reviewStatus !== "approved" && !s.featured)}
          title={s.reviewStatus !== "approved" ? "Approve it first" : undefined}
          onClick={() => act({ featured: !s.featured })}
        >
          {s.featured ? "Remove from showcase" : "Feature in showcase"}
        </Button>
      </div>
    </li>
  );
}

export function SubmissionsCard({ cohort, onChange }: { cohort: Cohort; onChange: () => void }) {
  const { data, loading, error, reload } = useAsync(() => adminProjectsApi.submissions(cohort.id), [cohort.id]);
  const [close, setClose] = useState(isoToLocalInput(cohort.submissionsCloseAt));
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveClose(value: string) {
    setActionError(null);
    try {
      await adminProjectsApi.settings(cohort.id, { submissionsCloseAt: value ? localInputToIso(value) : null });
      setNotice(value ? "Deadline saved." : "Deadline cleared.");
      onChange();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  return (
    <Card
      title="Projects"
      action={
        <Link href={`/admin/cohorts/${cohort.id}/grades`} className="text-sm font-medium text-teal-700 hover:underline">
          Grades and certificates
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-slate-600">
            Submissions close (optional, your timezone)
            <Input type="datetime-local" className="mt-1" value={close} onChange={(e) => setClose(e.target.value)} />
          </label>
          <Button size="sm" variant="secondary" onClick={() => saveClose(close)}>
            Save deadline
          </Button>
          {close && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setClose("");
                void saveClose("");
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {notice && <Notice>{notice}</Notice>}
        <ErrorBanner message={actionError ?? error} onRetry={error ? reload : undefined} />

        {loading && !data ? (
          <PageLoader />
        ) : data && data.items.length === 0 ? (
          <Empty>Nothing submitted yet.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data?.items.map((s) => (
              <Row
                key={s.id}
                s={s}
                onError={setActionError}
                onChange={() => {
                  void reload();
                }}
              />
            ))}
          </ul>
        )}
        {!!data?.missing.length && (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-medium">Not submitted yet ({data.missing.length})</p>
            <ul className="mt-1 list-disc pl-5">
              {data.missing.map((m, i) => (
                <li key={i}>
                  {m.name ? `${m.name}: ` : ""}
                  {m.members.join(", ")}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
