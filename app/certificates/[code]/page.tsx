"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { ErrorBanner, PageLoader } from "@/components/ui";
import { publicProjectsApi } from "@/lib/api/projects";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function Certificate() {
  const { code } = useParams<{ code: string }>();
  const { data, loading, error, reload } = useAsync(() => publicProjectsApi.checkCertificate(code), [code]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) {
    return (
      <div className="space-y-3">
        <ErrorBanner message={error ?? "Certificate not found"} onRetry={reload} />
        <p className="text-sm text-slate-600">Check the code and try again. Codes look like EC5C-AB12-CD34.</p>
      </div>
    );
  }
  if (!data.valid) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-lg font-semibold text-red-800">This certificate is no longer valid</p>
        <p className="mt-1 text-sm text-red-700">
          Code {data.code} ({data.cohortName}) was revoked.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <p className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800">Verified: this certificate is genuine</p>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
            Print or save as PDF
          </button>
          <Link href="/" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
            Home
          </Link>
        </div>
      </div>

      <div className="rounded-xl border-4 border-double border-teal-700 bg-white p-10 text-center shadow-sm print:rounded-none print:shadow-none">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-teal-700">Edu-Champs</p>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Certificate of Completion</h1>
        <p className="mt-8 text-sm text-slate-500">This is to certify that</p>
        <p className="mt-3 text-4xl font-semibold text-slate-900">{data.name}</p>
        <p className="mt-6 text-slate-600">has successfully completed</p>
        <p className="mt-2 text-2xl font-semibold text-teal-800">{data.cohortName}</p>
        <div className="mt-10 flex flex-wrap items-end justify-center gap-x-16 gap-y-4 text-sm text-slate-600">
          <div>
            <p className="font-medium text-slate-900">{data.issuedAt ? fmtDate(data.issuedAt) : ""}</p>
            <p className="text-xs">Date issued</p>
          </div>
          {data.studentId && (
            <div>
              <p className="font-medium text-slate-900">{data.studentId}</p>
              <p className="text-xs">Student ID</p>
            </div>
          )}
          <div>
            <p className="font-mono font-medium text-slate-900">{data.code}</p>
            <p className="text-xs">Certificate code</p>
          </div>
        </div>
        <p className="mt-8 text-xs text-slate-400">Verify at {typeof window !== "undefined" ? window.location.host : ""}/certificates/{data.code}</p>
      </div>
    </div>
  );
}

export default function CertificatePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Certificate />
    </Suspense>
  );
}
