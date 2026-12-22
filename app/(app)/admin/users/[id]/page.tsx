"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { ReasonPrompt } from "@/components/ReasonPrompt";
import { DevicesTable, EventsTable } from "@/components/Tracking";
import { ViewAsButton } from "@/components/ViewAsButton";
import { Badge, Button, Card, ErrorBanner, Notice, PageHeader, PageLoader } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import type { AuthSession } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function AdminUserPage() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => adminApi.user(id), [id]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [suspending, setSuspending] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (!data) return <ErrorBanner message={error ?? "User not found"} onRetry={reload} />;

  const { user, enrollments, sessions, events } = data;
  const isSelf = me?.id === user.id;
  const activeDevices = sessions.filter((s) => s.active).length;

  async function run(fn: () => Promise<unknown>, confirm?: string) {
    if (confirm && !window.confirm(confirm)) return;
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  return (
    <>
      <PageHeader
        title={user.name}
        subtitle={user.email}
        action={
          <div className="flex gap-2">
            <Badge tone={user.role === "admin" ? "blue" : "slate"}>{user.role}</Badge>
            <Badge tone={user.status === "active" ? "green" : "red"}>{user.status}</Badge>
          </div>
        }
      />

      <div className="space-y-5">
        <ErrorBanner message={actionError} />

        <Card title="Account">
          <dl className="grid gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-slate-500">Country</dt>
              <dd className="font-medium">{user.country ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Joined</dt>
              <dd className="font-medium">{fmtDate(user.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Last login</dt>
              <dd className="font-medium">{fmtDateTime(user.lastLoginAt)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Devices logged in</dt>
              <dd className="font-medium">{activeDevices}</dd>
            </div>
          </dl>

          {user.status === "suspended" && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              <span className="font-medium">Suspended{user.suspendedAt ? ` on ${fmtDate(user.suspendedAt)}` : ""}.</span>{" "}
              {user.suspendedReason ?? "No reason recorded."}
            </div>
          )}
          {suspending && (
            <div className="mt-4">
              <ReasonPrompt
                title={`Suspend ${user.name}? They are signed out everywhere and blocked from logging in. The reason is shown to them at login.`}
                confirmLabel="Suspend account"
                onCancel={() => setSuspending(false)}
                onSubmit={async (reason) => {
                  await adminApi.updateUser(user.id, { status: "suspended", reason });
                  setSuspending(false);
                  await reload();
                }}
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            {user.status === "active" ? (
              <Button
                variant="danger"
                size="sm"
                disabled={isSelf}
                onClick={() => setSuspending(true)}
              >
                Suspend account
              </Button>
            ) : (
              <Button size="sm" onClick={() => run(() => adminApi.updateUser(user.id, { status: "active" }))}>
                Reactivate account
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={isSelf}
              onClick={() =>
                run(() => adminApi.updateUser(user.id, { role: user.role === "admin" ? "student" : "admin" }), `Change ${user.name}'s role?`)
              }
            >
              {user.role === "admin" ? "Make student" : "Make admin"}
            </Button>
            {user.status === "active" && <ViewAsButton userId={user.id} name={user.name} />}
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                run(async () => {
                  setTempPassword(await adminApi.resetPassword(user.id));
                }, `Reset ${user.name}'s password? They will be signed out everywhere.`)
              }
            >
              Reset password
            </Button>
            {isSelf && <span className="self-center text-xs text-slate-500">You can&apos;t suspend or demote yourself.</span>}
          </div>

          {tempPassword && (
            <div className="mt-4">
              <Notice tone="amber">
                Temporary password (shown once):{" "}
                <code className="rounded bg-white px-2 py-0.5 font-mono">{tempPassword}</code>{" "}
                <CopyButton text={tempPassword} />
              </Notice>
            </div>
          )}
        </Card>

        <Card title="Cohorts">
          {enrollments.length ? (
            <ul className="space-y-2 text-sm">
              {enrollments.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/cohorts/${e.cohort.id}`} className="font-medium text-teal-800 hover:underline">
                    {e.cohort.name}
                  </Link>
                  <Badge tone={e.status === "removed" ? "red" : "slate"}>{e.status}</Badge>
                  {e.team && <span className="text-slate-500">{e.team.name}</span>}
                  {e.status === "removed" && e.removedReason && <span className="text-slate-500">: {e.removedReason}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Not in any cohort.</p>
          )}
        </Card>

        <Card
          title="Devices and sessions"
          action={
            activeDevices > 0 ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => run(() => adminApi.revokeAll(user.id), `Sign ${user.name} out of all ${activeDevices} device(s)?`)}
              >
                Sign out everywhere
              </Button>
            ) : undefined
          }
        >
          <DevicesTable
            sessions={sessions}
            busyId={busyId}
            onRevoke={(s: AuthSession) =>
              run(async () => {
                setBusyId(s.id);
                try {
                  await adminApi.revokeSession(user.id, s.id);
                } finally {
                  setBusyId(null);
                }
              })
            }
          />
        </Card>

        <Card title="Login and security history">
          <EventsTable events={events} />
        </Card>
      </div>
    </>
  );
}
