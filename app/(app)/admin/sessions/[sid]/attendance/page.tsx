"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, Empty, ErrorBanner, Notice, PageHeader, PageLoader, Select, Table, Td } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import type { AttendanceStatus } from "@/lib/api/types";
import { fmtDateTime, fmtTime } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

type Marks = Record<string, AttendanceStatus | "">;

export default function AttendancePage() {
  const { sid } = useParams<{ sid: string }>();
  const { data, loading, error, reload } = useAsync(() => adminApi.roster(sid), [sid]);
  const [marks, setMarks] = useState<Marks>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState<number | null>(null);

  useEffect(() => {
    if (data) setMarks(Object.fromEntries(data.items.map((i) => [i.user.id, i.status ?? ""])));
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (!data) return <ErrorBanner message={error ?? "Session not found"} onRetry={reload} />;

  const { session, items } = data;

  async function save() {
    // Only send people who have actually been marked
    const records = Object.entries(marks)
      .filter(([, status]) => status)
      .map(([userId, status]) => ({ userId, status: status as AttendanceStatus }));
    if (!records.length) return;
    setSaving(true);
    setSaveError(null);
    setSaved(null);
    try {
      const res = await adminApi.saveAttendance(sid, records);
      setSaved(res.saved);
    } catch (err) {
      setSaveError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  const markAll = (status: AttendanceStatus) =>
    setMarks(Object.fromEntries(items.map((i) => [i.user.id, status])));
  const counts = Object.values(marks).reduce<Record<string, number>>((acc, s) => {
    if (s) acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={`${session.title} · ${fmtDateTime(session.startsAt)}`}
        action={
          <Link href={`/admin/cohorts/${session.cohort}`} className="text-sm text-slate-600 hover:underline">
            ← Back to cohort
          </Link>
        }
      />
      <Card
        action={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => markAll("present")}>
              Mark all present
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              Save
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <ErrorBanner message={saveError} />
          {saved !== null && <Notice>Saved {saved} marks.</Notice>}
          {items.length ? (
            <>
              <p className="text-xs text-slate-500">
                {counts.present ?? 0} present · {counts.late ?? 0} late · {counts.absent ?? 0} absent ·{" "}
                {counts.excused ?? 0} excused
              </p>
              <Table head={["Student", "Country", "Status"]}>
                {items.map((i) => (
                  <tr key={i.user.id}>
                    <Td>
                      <div className="font-medium">{i.user.name}</div>
                      <div className="text-xs text-slate-500">{i.user.email}</div>
                    </Td>
                    <Td>{i.user.country ?? "—"}</Td>
                    <Td>
                      <Select
                        value={marks[i.user.id] ?? ""}
                        onChange={(e) => setMarks((m) => ({ ...m, [i.user.id]: e.target.value as AttendanceStatus | "" }))}
                        className="max-w-40"
                      >
                        <option value="">Not marked</option>
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                        <option value="excused">Excused</option>
                      </Select>
                      {i.source === "auto" && i.joinedAt && (
                        <div className="mt-1 text-xs text-slate-500">Joined via link at {fmtTime(i.joinedAt)}</div>
                      )}
                    </Td>
                  </tr>
                ))}
              </Table>
            </>
          ) : (
            <Empty>No members in this cohort yet.</Empty>
          )}
        </div>
      </Card>
    </>
  );
}
