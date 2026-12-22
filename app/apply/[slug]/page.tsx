"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Button, Card, ErrorBanner, Field, Input, Notice, PageLoader, Select, Textarea } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { publicApi } from "@/lib/api/public";
import type { ExperienceLevel } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function ApplyForm() {
  const { slug } = useParams<{ slug: string }>();
  const { user, loading: authLoading } = useAuth();
  const { data: cohort, loading, error } = useAsync(() => publicApi.cohort(slug), [slug]);
  const [form, setForm] = useState({ level: "beginner" as ExperienceLevel, github: "", motivation: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const next = encodeURIComponent(`/apply/${slug}`);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await publicApi.apply(slug, { ...form, github: form.github || undefined });
      setDone(true);
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  if ((loading && !cohort) || authLoading) return <PageLoader />;
  if (!cohort) {
    return (
      <Card>
        <ErrorBanner message={error ?? "This cohort is not accepting applications."} />
        <Link href="/apply" className="mt-3 inline-block text-sm font-medium text-teal-700 hover:underline">
          See open cohorts
        </Link>
      </Card>
    );
  }

  const heading = (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Apply to {cohort.name}</h1>
      {cohort.description && <p className="mt-2 text-slate-600">{cohort.description}</p>}
      {cohort.closesAt && <p className="mt-1 text-sm text-amber-700">Applications close {fmtDate(cohort.closesAt)}.</p>}
    </>
  );

  if (!user) {
    return (
      <>
        {heading}
        <Card className="mt-8" title="Create an account to apply">
          <p className="text-sm text-slate-600">
            Applications are tied to your Edu-Champs account, so we always know who you are. It takes a minute.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/signup?next=${next}`} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
              Sign up
            </Link>
            <Link href={`/login?next=${next}`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              I already have an account
            </Link>
          </div>
        </Card>
      </>
    );
  }

  if (done) {
    return (
      <Card title="Application received">
        <Notice>
          Thanks, {user.name.split(" ")[0]}. We will review your application for {cohort.name}. When you are accepted the cohort
          appears on your dashboard, along with your student ID.
        </Notice>
        <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-teal-700 hover:underline">
          Go to dashboard
        </Link>
      </Card>
    );
  }

  return (
    <>
      {heading}
      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-600">
          Applying as <span className="font-medium text-slate-900">{user.name}</span> ({user.email}).
        </p>
        <ErrorBanner message={formError} />
        <Field label="Coding experience">
          <Select value={form.level} onChange={set("level")}>
            <option value="beginner">Beginner: little or none</option>
            <option value="intermediate">Intermediate: I have built small things</option>
            <option value="advanced">Advanced: I build regularly</option>
          </Select>
        </Field>
        <Field label="GitHub profile (optional)">
          <Input value={form.github} onChange={set("github")} placeholder="github.com/your-name" />
        </Field>
        <Field label="Why do you want to join?" hint="A few sentences is plenty (at least 20 characters).">
          <Textarea required rows={5} minLength={20} maxLength={1500} value={form.motivation} onChange={set("motivation")} />
        </Field>
        <Button type="submit" loading={busy} className="w-full">
          Submit application
        </Button>
      </form>
    </>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ApplyForm />
    </Suspense>
  );
}
