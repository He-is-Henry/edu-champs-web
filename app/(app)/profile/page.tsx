"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { DeviceCard } from "@/components/NotificationDevice";
import { DevicesTable, EventsTable } from "@/components/Tracking";
import { Badge, Button, Card, ErrorBanner, Field, Input, Notice, PageHeader, PageLoader, Select } from "@/components/ui";
import { authApi } from "@/lib/api/auth";
import { apiError } from "@/lib/api/http";
import type { AuthSession } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { browserTimezone, fmtClock, fmtDate, timezoneList } from "@/lib/format";
import { ORG_TIMEZONE } from "@/lib/site";
import { useAsync } from "@/lib/hooks";

function ChangePassword({ forced }: { forced: boolean }) {
  const { reload } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const { otherSessionsRevoked } = await authApi.changePassword({ currentPassword: current, newPassword: next });
      setDone(
        otherSessionsRevoked
          ? `Password changed. ${otherSessionsRevoked} other device(s) were signed out.`
          : "Password changed.",
      );
      setCurrent("");
      setNext("");
      await reload();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Change password">
      {forced && (
        <div className="mb-4">
          <Notice tone="amber">You&apos;re using a temporary password. Please choose your own now.</Notice>
        </div>
      )}
      <form onSubmit={submit} className="max-w-sm space-y-3">
        <ErrorBanner message={error} />
        {done && <Notice>{done}</Notice>}
        <Field label="Current password">
          <Input type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" hint="At least 8 characters.">
          <Input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Button type="submit" loading={busy}>
          Update password
        </Button>
      </form>
    </Card>
  );
}

function Devices() {
  const { data, error, reload } = useAsync(() => authApi.sessions());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function revoke(s: AuthSession) {
    setBusyId(s.id);
    setActionError(null);
    try {
      await authApi.revokeSession(s.id);
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function revokeOthers() {
    if (!window.confirm("Sign out of every other device?")) return;
    try {
      await authApi.revokeOthers();
      await reload();
    } catch (err) {
      setActionError(apiError(err));
    }
  }

  return (
    <Card
      title="Where you're logged in"
      action={
        (data?.length ?? 0) > 1 ? (
          <Button variant="danger" size="sm" onClick={revokeOthers}>
            Sign out other devices
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-3">
        <ErrorBanner message={error ?? actionError} />
        <DevicesTable sessions={data ?? []} onRevoke={revoke} busyId={busyId} />
        <p className="text-xs text-slate-500">
          If you see a device or place you don&apos;t recognise, sign it out and change your password.
        </p>
      </div>
    </Card>
  );
}

function History() {
  const { data, error } = useAsync(() => authApi.loginHistory());
  return (
    <Card title="Recent activity">
      <ErrorBanner message={error} />
      <EventsTable events={data ?? []} />
    </Card>
  );
}

function ChangeEmail() {
  const { user, reload } = useAuth();
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.changeEmail({ currentPassword, newEmail });
      await reload();
      setDone(
        res.otherSessionsRevoked
          ? `Email changed. ${res.otherSessionsRevoked} other device(s) were signed out.`
          : "Email changed.",
      );
      setOpen(false);
      setNewEmail("");
      setCurrentPassword("");
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Email">
      <div className="space-y-3 text-sm">
        <p>
          Your login email is <span className="font-medium">{user?.email}</span>. This is also where Edu-Champs emails will go once
          email is switched on.
        </p>
        {done && <Notice>{done}</Notice>}
        {open ? (
          <form onSubmit={submit} className="space-y-3">
            <ErrorBanner message={error} />
            <Field label="New email">
              <Input type="email" required autoComplete="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
            </Field>
            <Field label="Current password" hint="We ask for it so that nobody using your open browser can swap your email. Your other devices will be signed out.">
              <Input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" size="sm" loading={busy}>
                Change email
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => { setOpen(true); setDone(null); }}>
            Change email
          </Button>
        )}
      </div>
    </Card>
  );
}

function TimezoneCard() {
  const { user, reload } = useAuth();
  const detected = useMemo(() => browserTimezone(), []);
  const zones = useMemo(() => timezoneList([user?.timezone, detected, ORG_TIMEZONE]), [user?.timezone, detected]);
  const [value, setValue] = useState(user?.timezone ?? detected);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  async function save(tz: string) {
    setBusy(true);
    setError(null);
    try {
      await authApi.updateProfile({ timezone: tz });
      await reload();
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  }

  return (
    <Card title="Timezone">
      <div className="space-y-3 text-sm">
        <p className="text-slate-600">
          Session times are shown in this timezone.{" "}
          {user?.timezone && user.timezone !== detected ? (
            <>
              Your browser reports <span className="font-medium">{detected}</span>.
            </>
          ) : (
            "We detected it from your browser. Change it if it's wrong."
          )}
        </p>
        <ErrorBanner message={error} />
        <div className="flex flex-wrap items-center gap-2">
          <Select value={value} onChange={(e) => setValue(e.target.value)} className="max-w-xs">
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </Select>
          <Button size="sm" loading={busy} disabled={value === user?.timezone} onClick={() => save(value)}>
            Save
          </Button>
          {user?.timezone !== detected && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => save(detected)}>
              Use detected ({detected})
            </Button>
          )}
        </div>
        {now && (
          <p className="text-slate-500">
            Edu-Champs time (Lagos): <span className="font-mono">{fmtClock(now, ORG_TIMEZONE)}</span> · Your time:{" "}
            <span className="font-mono">{fmtClock(now, value)}</span>
          </p>
        )}
      </div>
    </Card>
  );
}

function ProfileContent() {
  const { user, enrollments } = useAuth();
  const params = useSearchParams();
  if (!user) return <PageLoader />;

  return (
    <>
      <PageHeader title="Your profile" />
      <div className="space-y-5">
        <Card>
          <dl className="grid gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="break-all font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Country</dt>
              <dd className="font-medium">{user.country ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium capitalize">{user.role}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Edu-Champs record">
          {enrollments.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {enrollments.map((e) => (
                <li key={e.id} className="rounded-lg border border-teal-100 bg-teal-50/50 p-3">
                  <div className="font-medium text-teal-900">{e.cohort.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <Badge tone={e.status === "completed" ? "green" : e.status === "withdrawn" ? "slate" : "teal"}>
                      {e.status === "completed" ? "Completed" : e.status === "withdrawn" ? "Withdrew" : "Participant"}
                    </Badge>
                    {e.studentId && <span className="font-mono font-medium text-teal-900">{e.studentId}</span>}
                    <span>Joined {fmtDate(e.createdAt)}</span>
                    {e.team && <span>· {e.team.name}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No cohorts yet.</p>
          )}
        </Card>

        <div id="notifications">
          <DeviceCard title="Notifications on this device" />
          <p className="mt-2 text-xs text-slate-500">
            Choose what you get, and read your inbox, on the{" "}
            <Link href="/notifications" className="font-medium text-teal-700 hover:underline">Notifications page</Link>.
          </p>
        </div>

        <ChangeEmail />

        <TimezoneCard />

        <ChangePassword forced={user.mustChangePassword || params.get("changePassword") === "1"} />
        <Devices />
        <History />
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileContent />
    </Suspense>
  );
}
