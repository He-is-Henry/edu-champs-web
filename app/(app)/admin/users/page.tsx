"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBanner,
  Field,
  Input,
  Notice,
  PageHeader,
  PageLoader,
  Select,
  Table,
  Td,
} from "@/components/ui";
import { CopyButton } from "@/components/CopyButton";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import { countryNames, timeAgo } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function AdminUsers() {
  const [filters, setFilters] = useState({ q: "", cohort: "", country: "", status: "" });
  const [page, setPage] = useState(1);
  const cohorts = useAsync(() => adminApi.cohorts());
  const countries = useMemo(() => countryNames(), []);

  const users = useAsync(
    () =>
      adminApi.users({
        q: filters.q || undefined,
        cohort: filters.cohort || undefined,
        country: filters.country || undefined,
        status: filters.status || undefined,
        page,
        limit: 20,
      }),
    [filters, page],
  );

  const setFilter = (k: keyof typeof filters) => (e: { target: { value: string } }) => {
    setPage(1);
    setFilters((f) => ({ ...f, [k]: e.target.value }));
  };

  const [form, setForm] = useState({ name: "", email: "", country: "", cohortId: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; tempPassword: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    setCreated(null);
    try {
      const res = await adminApi.createUser({
        name: form.name,
        email: form.email,
        country: form.country || undefined,
        cohortId: form.cohortId || undefined,
      });
      setCreated({ email: res.user.email, tempPassword: res.tempPassword });
      setForm({ name: "", email: "", country: "", cohortId: "" });
      users.reload();
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  const data = users.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <>
      <PageHeader title="Users" subtitle={data ? `${data.total} accounts` : undefined} />

      <div className="space-y-5">
        <Card>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input placeholder="Search name or email" value={filters.q} onChange={setFilter("q")} />
            <Select value={filters.cohort} onChange={setFilter("cohort")}>
              <option value="">All cohorts</option>
              {cohorts.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={filters.country} onChange={setFilter("country")}>
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select value={filters.status} onChange={setFilter("status")}>
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>

          <ErrorBanner message={users.error} onRetry={users.reload} />
          {users.loading && !data ? (
            <PageLoader />
          ) : data?.items.length ? (
            <>
              <Table head={["Name", "Country", "Role", "Status", "Last login"]}>
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <Td>
                      <Link href={`/admin/users/${u.id}`} className="font-medium text-teal-800 hover:underline">
                        {u.name}
                      </Link>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </Td>
                    <Td>{u.country ?? "—"}</Td>
                    <Td>
                      <Badge tone={u.role === "admin" ? "blue" : "slate"}>{u.role}</Badge>
                    </Td>
                    <Td>
                      <Badge tone={u.status === "active" ? "green" : "red"}>{u.status}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-slate-600">{timeAgo(u.lastLoginAt)}</Td>
                  </tr>
                ))}
              </Table>
              <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                <span>
                  Page {data.page} of {pages}
                </span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <Empty>No users match those filters.</Empty>
          )}
        </Card>

        <Card title="Create an account manually">
          <form onSubmit={create} className="space-y-3">
            <ErrorBanner message={formError} />
            {created && (
              <Notice tone="amber">
                <div>
                  Account created for <strong>{created.email}</strong>. Share this temporary password now. It is not shown
                  again:
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <code className="rounded bg-white px-2 py-1 font-mono">{created.tempPassword}</code>
                  <CopyButton text={created.tempPassword} />
                </div>
              </Notice>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Name">
                <Input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </Field>
              <Field label="Email">
                <Input type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </Field>
              <Field label="Country">
                <Select value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}>
                  <option value="">—</option>
                  {countries.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Add to cohort">
                <Select value={form.cohortId} onChange={(e) => setForm((f) => ({ ...f, cohortId: e.target.value }))}>
                  <option value="">None</option>
                  {cohorts.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button type="submit" loading={busy}>
              Create account
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
