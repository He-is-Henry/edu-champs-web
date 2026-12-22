"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Badge, Button, Card, Empty, ErrorBanner, Field, Input, PageHeader, PageLoader, Table, Td } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function AdminCohorts() {
  const router = useRouter();
  const { data, loading, error, reload } = useAsync(() => adminApi.cohorts());
  const [form, setForm] = useState({ name: "", description: "", startDate: "", endDate: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const cohort = await adminApi.createCohort({
        name: form.name,
        description: form.description || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      });
      router.push(`/admin/cohorts/${cohort.id}`);
    } catch (err) {
      setFormError(apiError(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Cohorts" subtitle="Each cohort has its own invite link, teams and schedule." />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            {loading && !data ? (
              <PageLoader />
            ) : error ? (
              <ErrorBanner message={error} onRetry={reload} />
            ) : data?.length ? (
              <Table head={["Cohort", "Status", "Members", "Dates"]}>
                {data.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <Td>
                      <Link href={`/admin/cohorts/${c.id}`} className="font-medium text-teal-800 hover:underline">
                        {c.name}
                      </Link>
                    </Td>
                    <Td>
                      <Badge tone={c.status === "active" ? "green" : "slate"}>{c.status}</Badge>
                    </Td>
                    <Td>{c.members ?? 0}</Td>
                    <Td className="whitespace-nowrap text-slate-600">
                      {fmtDate(c.startDate)} – {fmtDate(c.endDate)}
                    </Td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty>No cohorts yet. Create the first one.</Empty>
            )}
          </Card>
        </div>

        <Card title="New cohort">
          <form onSubmit={create} className="space-y-3">
            <ErrorBanner message={formError} />
            <Field label="Name">
              <Input required minLength={3} value={form.name} onChange={set("name")} placeholder="Edu-Champs 6.0" />
            </Field>
            <Field label="Description">
              <Input value={form.description} onChange={set("description")} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts">
                <Input type="date" value={form.startDate} onChange={set("startDate")} />
              </Field>
              <Field label="Ends">
                <Input type="date" value={form.endDate} onChange={set("endDate")} />
              </Field>
            </div>
            <Button type="submit" loading={busy} className="w-full">
              Create cohort
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
