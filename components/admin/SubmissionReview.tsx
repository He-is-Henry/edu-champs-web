"use client";

import { useState } from "react";
import { Badge, Button, ErrorBanner, Textarea } from "@/components/ui";
import { adminProjectsApi } from "@/lib/api/projects";
import { apiError } from "@/lib/api/http";
import type { AdminSubmission, ReviewStatus } from "@/lib/api/types";
import { fmtDateTime } from "@/lib/format";

const tone: Record<ReviewStatus, "amber" | "green" | "red"> = { pending: "amber", approved: "green", changes_requested: "red" };
const label: Record<ReviewStatus, string> = { pending: "Pending", approved: "Approved", changes_requested: "Changes requested" };

export function SubmissionRow({ s, onChange, onError }: { s: AdminSubmission; onChange: () => void; onError: (m: string | null) => void }) {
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

