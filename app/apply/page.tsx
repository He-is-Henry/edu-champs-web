"use client";

import Link from "next/link";
import { Badge, Card, Empty, ErrorBanner, PageLoader } from "@/components/ui";
import { publicApi } from "@/lib/api/public";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function ApplyIndexPage() {
  const { data, loading, error, reload } = useAsync(() => publicApi.cohorts(), []);

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Apply to a cohort</h1>
      <p className="mt-2 text-slate-600">
        These cohorts are open. Log in or sign up, fill in a short form and we will review it.
      </p>
      <div className="mt-8 space-y-4">
        <ErrorBanner message={error} onRetry={reload} />
        {loading && !data ? (
          <PageLoader />
        ) : data?.length ? (
          data.map((c) => (
            <Card key={c.id} title={c.name} action={c.closesAt ? <Badge tone="amber">Closes {fmtDate(c.closesAt)}</Badge> : <Badge tone="green">Open</Badge>}>
              {c.description && <p className="text-sm text-slate-700">{c.description}</p>}
              <p className="mt-2 text-sm text-slate-500">
                {c.startDate ? `Starts ${fmtDate(c.startDate)}` : null}
                {c.startDate && c.endDate ? " · " : null}
                {c.endDate ? `Ends ${fmtDate(c.endDate)}` : null}
              </p>
              <Link
                href={`/apply/${c.slug}`}
                className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                Apply now
              </Link>
            </Card>
          ))
        ) : !error ? (
          <Empty>No cohort is open right now. Check back soon.</Empty>
        ) : null}
      </div>
    </>
  );
}
