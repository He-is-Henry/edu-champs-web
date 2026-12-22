"use client";

import { useState } from "react";
import { ReasonPrompt } from "@/components/ReasonPrompt";
import { Badge, Button, Card, Empty, ErrorBanner, Input, Notice, PageLoader } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import type { Application, ApplicationStatus, Cohort } from "@/lib/api/types";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

const TABS: ApplicationStatus[] = ["pending", "enrolled", "rejected"];
const LABEL = { pending: "Pending", enrolled: "Accepted", rejected: "Rejected" } as const;
const tone = { pending: "amber", enrolled: "green", rejected: "red" } as const;

/** yyyy-mm-dd for <input type="date"> */
const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");

export function ApplicationsCard({ cohort, onChange }: { cohort: Cohort; onChange: () => void }) {
  const [tab, setTab] = useState<ApplicationStatus>("pending");
  const { data, loading, error, reload } = useAsync(() => adminApi.applications(cohort.id, tab), [cohort.id, tab]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const open = !!cohort.applications?.open;

  async function run(fn: () => Promise<void>) {
    setActionError(null);
    setNotice(null);
    try {
      await fn();
      await reload();
      onChange();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  const accept = (a: Application) =>
    run(async () => {
      const res = await adminApi.acceptApplication(a.id);
      setNotice(`${a.name} is now in the cohort${res.studentId ? ` with student ID ${res.studentId}` : ""}.`);
    });

  return (
    <Card
      title="Applications"
      action={<Badge tone={open ? "green" : "slate"}>{open ? "Accepting applications" : "Closed"}</Badge>}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => run(async () => void (await adminApi.setApplicationSettings(cohort.id, { open: !open })))}
          >
            {open ? "Stop accepting" : "Start accepting"}
          </Button>
          <label className="text-xs text-slate-600">
            Closes on (optional)
            <Input
              type="date"
              className="mt-1 w-44"
              defaultValue={toDateInput(cohort.applications?.closesAt)}
              onChange={(e) =>
                run(async () =>
                  void (await adminApi.setApplicationSettings(cohort.id, {
                    closesAt: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null,
                  })),
                )
              }
            />
          </label>
          {open && (
            <span className="text-xs text-slate-500">
              Public page: <code>/apply/{cohort.slug}</code>
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1 border-b border-slate-100">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${
                tab === t ? "border-teal-700 font-medium text-teal-800" : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {LABEL[t]} ({data?.counts[t] ?? 0})
            </button>
          ))}
        </div>

        <ErrorBanner message={error ?? actionError} />
        {notice && <Notice>{notice}</Notice>}

        {loading && !data ? (
          <PageLoader />
        ) : data?.items.length ? (
          <ul className="divide-y divide-slate-100">
            {data.items.map((a) => (
              <li key={a.id} className="space-y-2 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{a.name}</span>
                  <Badge tone={tone[a.status]}>{LABEL[a.status]}</Badge>
                  <Badge>{a.level}</Badge>
                  <span className="text-xs text-slate-500">
                    {a.email} · {a.country} · applied {fmtDate(a.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm text-slate-700">{a.motivation}</p>
                {a.github && <p className="break-all text-xs text-slate-500">GitHub: {a.github}</p>}
                {a.rejectionReason && <p className="text-xs text-slate-500">Reason: {a.rejectionReason}</p>}

                {rejecting === a.id ? (
                  <ReasonPrompt
                    title={`Reject ${a.name}?`}
                    confirmLabel="Reject"
                    placeholder="Optional note for your records"
                    optional
                    onCancel={() => setRejecting(null)}
                    onSubmit={async (reason) => {
                      await adminApi.rejectApplication(a.id, reason || undefined);
                      setRejecting(null);
                      await reload();
                      onChange();
                    }}
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(a.status === "pending" || a.status === "rejected") && (
                      <Button size="sm" onClick={() => accept(a)}>
                        Accept
                      </Button>
                    )}
                    {a.status === "pending" && (
                      <Button variant="danger" size="sm" onClick={() => setRejecting(a.id)}>
                        Reject
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No {LABEL[tab].toLowerCase()} applications.</Empty>
        )}
      </div>
    </Card>
  );
}
