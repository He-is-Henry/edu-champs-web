"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBanner, Notice, PageHeader, PageLoader } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { notificationsApi } from "@/lib/api/notifications";
import type { NotifyCategory, NotifyPrefs } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/hooks";
import { useInstall } from "@/lib/pwa";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push";

const CATEGORIES: { key: NotifyCategory; label: string; hint: string }[] = [
  { key: "sessions", label: "Sessions", hint: "A reminder shortly before a class starts" },
  { key: "quizzes", label: "Quizzes", hint: "When a quiz opens" },
  { key: "tasks", label: "Projects and assignments", hint: "New tasks and a reminder the day before they're due" },
  { key: "projects", label: "Project reviews", hint: "When your submission is approved or needs changes" },
  { key: "grades", label: "Grades", hint: "When grades are released" },
  { key: "certificates", label: "Certificates", hint: "When your certificate is ready" },
  { key: "applications", label: "Applications", hint: "Decisions on cohort applications" },
  { key: "announcements", label: "Announcements", hint: "Messages from the Edu-Champs team" },
];

function DeviceCard() {
  const install = useInstall();
  const [state, setState] = useState<"loading" | "on" | "off" | "denied" | "unsupported" | "server_off">("loading");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const config = await notificationsApi.config();
      if (!config.pushSupported) return setState("server_off");
      if (!pushSupported()) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const sub = await currentSubscription();
      setState(sub && Notification.permission === "granted" ? "on" : "off");
    } catch {
      setState("off");
    }
  }
  useEffect(() => {
    refresh();
  }, []);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  return (
    <Card title="This device">
      {state === "loading" && <p className="text-sm text-slate-500">Checking…</p>}
      {state === "on" && (
        <div className="space-y-3">
          <Notice>Notifications are on for this device.</Notice>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={busy}
              onClick={() => run(async () => { await notificationsApi.test(); setInfo("Test sent. It should arrive in a few seconds."); })}
            >
              Send a test
            </Button>
            <Button variant="secondary" size="sm" loading={busy} onClick={() => run(disablePush)}>
              Turn off on this device
            </Button>
          </div>
        </div>
      )}
      {state === "off" && (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">This device isn&apos;t set up yet. Only turn this on if the device is yours.</p>
          <Button
            loading={busy}
            onClick={() =>
              run(async () => {
                const r = await enablePush();
                if (r === "denied") setError("Blocked. Allow notifications for this site in your browser settings, then try again.");
              })
            }
          >
            Turn on notifications
          </Button>
        </div>
      )}
      {state === "denied" && (
        <Notice tone="amber">Notifications are blocked for this site. Allow them in your browser&apos;s site settings, then reload this page.</Notice>
      )}
      {state === "server_off" && (
        <Notice tone="amber">Push notifications aren&apos;t switched on for the platform yet. You&apos;ll still see everything in your inbox below.</Notice>
      )}
      {state === "unsupported" && (
        <Notice tone="amber">
          {install.needsManualSteps
            ? "On iPhone and iPad, tap Share, then “Add to Home Screen”, and open Edu-Champs from your home screen. Notifications work from there."
            : "This browser can't receive push notifications. You'll still see everything in your inbox below."}
        </Notice>
      )}
      <div className="mt-3 space-y-2">
        {info && <Notice>{info}</Notice>}
        <ErrorBanner message={error} />
      </div>

      {!install.installed && (install.canPrompt || install.needsManualSteps) && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="text-sm font-medium text-slate-900">Install the app</div>
          <p className="mt-1 text-sm text-slate-600">Add Edu-Champs to your home screen for quicker access.</p>
          {install.canPrompt && (
            <Button className="mt-2" size="sm" variant="secondary" onClick={install.install}>
              Install
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

function Preferences() {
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
          {CATEGORIES.map((c) => (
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
