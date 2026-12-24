"use client";

import { useCallback, useEffect, useState } from "react";
import { EventsTable } from "@/components/Tracking";
import { Button, Card, ErrorBanner, PageHeader } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import type { LoginEvent } from "@/lib/api/types";

const FILTERS = [
  { value: "", label: "Everything" },
  { value: "login", label: "Logins" },
  { value: "login_failed", label: "Failed logins" },
  { value: "signup", label: "Sign-ups" },
  { value: "logout", label: "Logouts" },
  { value: "session_revoked", label: "Sessions revoked" },
  { value: "password_changed", label: "Password changes" },
  { value: "password_reset", label: "Password resets" },
  { value: "email_changed", label: "Email changes" },
  { value: "account_suspended", label: "Suspensions" },
];

export default function SecurityLogPage() {
  const [type, setType] = useState("");
  const [items, setItems] = useState<LoginEvent[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (filter: string, before?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const page = await adminApi.loginEvents({ type: filter, before });
      setItems((prev) => (before ? [...prev, ...page.items] : page.items));
      setNext(page.nextBefore);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(type);
  }, [type, load]);

  return (
    <>
      <PageHeader title="Security log" subtitle="Every login and account-security event, newest first. Old entries are removed automatically after the retention period." />
      <Card
        action={
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by event"
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        }
      >
        <ErrorBanner message={error} onRetry={() => load(type)} />
        <EventsTable events={items} showUser />
        <div className="mt-4 flex items-center gap-3">
          {next && (
            <Button variant="secondary" loading={loading} onClick={() => load(type, next)}>
              Load more
            </Button>
          )}
          <span className="text-xs text-slate-500">
            {loading && !items.length ? "Loading…" : `${items.length} shown${next ? "" : ", that's all"}`}
          </span>
        </div>
      </Card>
    </>
  );
}
