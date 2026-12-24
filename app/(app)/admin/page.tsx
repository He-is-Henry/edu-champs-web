"use client";

import Link from "next/link";
import { EventsTable } from "@/components/Tracking";
import { Card, ErrorBanner, PageHeader, PageLoader } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { useAsync } from "@/lib/hooks";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-semibold tracking-tight">{value}</div>
    </Card>
  );
}

export default function AdminOverview() {
  const { data, loading, error, reload } = useAsync(() => adminApi.stats());
  if (loading && !data) return <PageLoader />;
  if (!data) return <ErrorBanner message={error} onRetry={reload} />;

  const max = Math.max(1, ...data.byCountry.map((c) => c.count));

  return (
    <>
      <PageHeader title="Admin overview" subtitle="Everyone across all cohorts." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students" value={data.students} />
        <Stat label="All accounts" value={data.users} />
        <Stat label="Pending applications" value={data.pendingApplications} />
        <Stat label="Devices logged in" value={data.activeSessions} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card title="Reach by country" className="lg:col-span-1">
          {data.byCountry.length ? (
            <ul className="space-y-2 text-sm">
              {data.byCountry.map((c) => (
                <li key={c.country}>
                  <div className="flex justify-between">
                    <span>{c.country}</span>
                    <span className="text-slate-500">{c.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-teal-600" style={{ width: `${(c.count / max) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No countries recorded yet.</p>
          )}
        </Card>

        <Card
          title="Recent logins and security events"
          className="lg:col-span-2"
          action={<Link href="/admin/security" className="text-sm font-medium text-teal-700 hover:underline">View all</Link>}
        >
          <EventsTable events={data.recentEvents} showUser />
        </Card>
      </div>
    </>
  );
}
