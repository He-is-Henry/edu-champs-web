"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Empty, ErrorBanner, PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthProvider";
import { apiError } from "@/lib/api/http";
import { notificationsApi } from "@/lib/api/notifications";
import type { NotifyCategory, NotifyPrefs } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/hooks";
import { DeviceCard } from "@/components/NotificationDevice";

const CATEGORIES: { key: NotifyCategory; label: string; hint: string; adminOnly?: boolean }[] = [
  { key: "sessions", label: "Sessions", hint: "A reminder shortly before a class starts" },
  { key: "quizzes", label: "New quizzes", hint: "When a quiz opens" },
  { key: "quizClosing", label: "Quiz closing soon", hint: "A reminder the day before a quiz closes, if you haven't taken it" },
  { key: "schedule", label: "Schedule changes", hint: "When a session is added or moved" },
  { key: "tasks", label: "Projects and assignments", hint: "New tasks and a reminder the day before they're due" },
  { key: "projects", label: "Project reviews", hint: "When your submission is approved or needs changes" },
  { key: "grades", label: "Grades", hint: "When grades are released" },
  { key: "certificates", label: "Certificates", hint: "When your certificate is ready" },
  { key: "applications", label: "Applications", hint: "Decisions on cohort applications" },
  { key: "announcements", label: "Announcements", hint: "Messages from the Edu-Champs team" },
  { key: "newApplications", label: "New applications", hint: "When someone applies to a cohort", adminOnly: true },
];

function Preferences() {
  const { user } = useAuth();
  const prefs = useAsync(() => notificationsApi.prefs(), []);
  const [local, setLocal] = useState<NotifyPrefs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = local ?? prefs.data?.prefs;

  async function toggle(key: NotifyCategory) {
    if (!current) return;
    const next = { ...current, [key]: !current[key] };
    setLocal(next);
    try {
      setLocal(await notificationsApi.setPrefs({ [key]: next[key] }));
      setError(null);
    } catch (e) {
      setLocal(current);
      setError(apiError(e));
    }
  }

  return (
    <Card title="What you get">
      <ErrorBanner message={prefs.error ?? error} />
      {!current ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {CATEGORIES.filter((c) => !c.adminOnly || user?.role === "admin").map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <div className="text-sm font-medium text-slate-900">{c.label}</div>
                <div className="text-xs text-slate-500">{c.hint}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={current[c.key]}
                aria-label={c.label}
                onClick={() => toggle(c.key)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${current[c.key] ? "bg-teal-600" : "bg-slate-300"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${current[c.key] ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Inbox() {
  const router = useRouter();
  const inbox = useAsync(() => notificationsApi.list(50), []);
  const items = inbox.data?.items ?? [];

  return (
    <Card
      title={`Inbox${inbox.data?.unread ? ` (${inbox.data.unread} new)` : ""}`}
      action={
        inbox.data?.unread ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await notificationsApi.markRead();
              inbox.reload();
            }}
          >
            Mark all read
          </Button>
        ) : undefined
      }
    >
      <ErrorBanner message={inbox.error} onRetry={inbox.reload} />
      {inbox.loading && !inbox.data ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : !items.length ? (
        <Empty>Nothing here yet.</Empty>
      ) : (
        <ul className="-my-2 divide-y divide-slate-100">
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className="flex w-full items-start gap-3 py-3 text-left hover:bg-slate-50"
                onClick={async () => {
                  if (!n.readAt) await notificationsApi.markRead([n.id]).catch(() => undefined);
                  if (n.url) router.push(n.url);
                  else inbox.reload();
                }}
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-teal-600"}`} />
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${n.readAt ? "text-slate-700" : "font-semibold text-slate-900"}`}>{n.title}</span>
                  {n.body && <span className="block text-sm text-slate-600">{n.body}</span>}
                  <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Choose what reaches you, and on which device." />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <DeviceCard />
          <Preferences />
        </div>
        <Inbox />
      </div>
    </>
  );
}
