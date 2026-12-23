"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ReasonPrompt } from "@/components/ReasonPrompt";
import { Badge, Button, Card, Empty, ErrorBanner, Input, Notice, PageHeader, PageLoader, Select, Table, Td } from "@/components/ui";
import { adminApi } from "@/lib/api/admin";
import { apiError } from "@/lib/api/http";
import { adminProjectsApi, type ScoreInput } from "@/lib/api/projects";
import type { GradeRow, ManualPart } from "@/lib/api/types";
import { useAsync } from "@/lib/hooks";

const PARTS: { key: ManualPart; label: string }[] = [
  { key: "research", label: "Research" },
  { key: "collaboration", label: "Collab." },
  { key: "functionality", label: "Function." },
  { key: "ui", label: "UI" },
  { key: "presentation", label: "Present." },
];

/** "" clears a part, anything else must be a number */
type Draft = Record<ManualPart, string>;
const toDraft = (r: GradeRow): Draft =>
  Object.fromEntries(PARTS.map((p) => [p.key, r.scores[p.key] === null ? "" : String(r.scores[p.key])])) as Draft;

function toScores(d: Draft): ScoreInput {
  return Object.fromEntries(PARTS.map((p) => [p.key, d[p.key].trim() === "" ? null : Number(d[p.key])])) as ScoreInput;
}

export default function GradesPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload, setData } = useAsync(() => adminProjectsApi.grades(id), [id]);
  const { data: cohort, reload: reloadCohort } = useAsync(() => adminApi.cohort(id), [id]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [revoking, setRevoking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [minTotal, setMinTotal] = useState("50");
  const [teamId, setTeamId] = useState("");
  const [teamDraft, setTeamDraft] = useState<Draft>({ research: "", collaboration: "", functionality: "", ui: "", presentation: "" });

  useEffect(() => {
    if (!data) return;
    setDrafts(Object.fromEntries(data.items.map((r) => [r.user.id, toDraft(r)])));
    setComments(Object.fromEntries(data.items.map((r) => [r.user.id, r.comment])));
  }, [data]);

  const teams = useMemo(() => {
    const m = new Map<string, string>();
    data?.items.forEach((r) => r.team && m.set(r.team.id, r.team.name));
    return [...m];
  }, [data]);

  const dirty = useMemo(
    () => (data?.items ?? []).filter((r) => {
      const d = drafts[r.user.id];
      return d && (PARTS.some((p) => d[p.key] !== toDraft(r)[p.key]) || (comments[r.user.id] ?? "") !== r.comment);
    }),
    [data, drafts, comments],
  );

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      // Our own validation errors carry a readable message; everything else goes through apiError
      setActionError(err instanceof Error && err.name !== "AxiosError" ? err.message : apiError(err));
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      // Check numbers here so a typo doesn't become a confusing server error
      for (const r of dirty) {
        for (const p of PARTS) {
          const v = drafts[r.user.id][p.key].trim();
          if (v !== "" && !Number.isFinite(Number(v))) throw new Error(`${r.user.name}: "${v}" is not a number`);
        }
      }
      const items = await adminProjectsApi.saveGrades(
        id,
        dirty.map((r) => ({ userId: r.user.id, scores: toScores(drafts[r.user.id]), comment: comments[r.user.id] ?? "" })),
      );
      setData((d) => (d ? { ...d, items } : d));
      setNotice(`Saved ${dirty.length} ${dirty.length === 1 ? "person" : "people"}.`);
    });

  const applyTeam = () =>
    run(async () => {
      const scores = Object.fromEntries(PARTS.filter((p) => teamDraft[p.key].trim() !== "").map((p) => [p.key, Number(teamDraft[p.key])])) as ScoreInput;
      if (!Object.keys(scores).length) throw new Error("Enter at least one mark to apply");
      const items = await adminProjectsApi.saveTeamGrades(id, teamId, scores);
      setData((d) => (d ? { ...d, items } : d));
      setNotice("Marks applied to the whole team.");
    });

  const release = () =>
    run(async () => {
      await adminProjectsApi.settings(id, { gradesReleased: !data?.gradesReleased });
      await reload();
      await reloadCohort();
    });

  const issue = (body: { userIds?: string[]; minTotal?: number }) =>
    run(async () => {
      const res = await adminProjectsApi.issueCertificates(id, body);
      setNotice(`Issued ${res.issued} certificate${res.issued === 1 ? "" : "s"}${res.skipped ? `, ${res.skipped} already had one` : ""}.`);
      setSelected(new Set());
      await reload();
    });

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Not found"} onRetry={reload} />;
  const toggle = (uid: string) => setSelected((s) => { const n = new Set(s); if (n.has(uid)) n.delete(uid); else n.add(uid); return n; });

  return (
    <>
      <PageHeader
        title="Grades and certificates"
        subtitle={
          <Link href={`/admin/cohorts/${id}`} className="text-teal-700 hover:underline">
            Back to {cohort?.cohort.name ?? "cohort"}
          </Link>
        }
        action={
          <Button variant={data.gradesReleased ? "secondary" : "primary"} onClick={release} disabled={busy}>
            {data.gradesReleased ? "Hide grades from students" : "Release grades to students"}
          </Button>
        }
      />
      <div className="space-y-5">
        {notice && <Notice>{notice}</Notice>}
        <ErrorBanner message={actionError} />
        <p className="text-sm text-slate-600">
          Marks: research {data.max.research}, quizzes {data.max.quizzes} (worked out from quiz results), collaboration {data.max.collaboration}, functionality{" "}
          {data.max.functionality}, UI {data.max.ui}, presentation {data.max.presentation}. Students see their grade only after you release it.
        </p>

        {teams.length > 0 && (
          <Card title="Mark a whole team">
            <p className="mb-3 text-xs text-slate-500">Useful for project marks. Leave a box empty to leave that part as it is. You can still adjust individuals afterwards.</p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs text-slate-600">
                Team
                <Select className="mt-1" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  <option value="">Choose…</option>
                  {teams.map(([tid, name]) => (
                    <option key={tid} value={tid}>{name}</option>
                  ))}
                </Select>
              </label>
              {PARTS.map((p) => (
                <label key={p.key} className="w-20 text-xs text-slate-600">
                  {p.label} /{data.max[p.key]}
                  <Input className="mt-1" inputMode="decimal" value={teamDraft[p.key]} onChange={(e) => setTeamDraft((d) => ({ ...d, [p.key]: e.target.value }))} />
                </label>
              ))}
              <Button variant="secondary" onClick={applyTeam} disabled={!teamId || busy}>
                Apply to team
              </Button>
            </div>
          </Card>
        )}

        <Card
          title={`Grades (${data.items.length})`}
          action={
            <Button size="sm" onClick={save} loading={busy} disabled={!dirty.length}>
              Save {dirty.length ? `(${dirty.length})` : ""}
            </Button>
          }
        >
          {data.items.length === 0 ? (
            <Empty>No active members.</Empty>
          ) : (
            <Table head={["Student", "Team", ...PARTS.map((p) => `${p.label} /${data.max[p.key]}`), `Quizzes /${data.max.quizzes}`, "Total", "Comment"]}>
              {data.items.map((r) => (
                <tr key={r.user.id}>
                  <Td>
                    <div className="font-medium text-slate-900">{r.user.name}</div>
                    <div className="text-xs text-slate-500">{r.studentId ?? ""}</div>
                  </Td>
                  <Td>{r.team?.name ?? "-"}</Td>
                  {PARTS.map((p) => (
                    <Td key={p.key}>
                      <Input
                        className="w-16 px-2 py-1"
                        inputMode="decimal"
                        aria-label={`${r.user.name} ${p.label}`}
                        value={drafts[r.user.id]?.[p.key] ?? ""}
                        onChange={(e) => setDrafts((d) => ({ ...d, [r.user.id]: { ...d[r.user.id], [p.key]: e.target.value } }))}
                      />
                    </Td>
                  ))}
                  <Td>{r.quizzes}</Td>
                  <Td>
                    <span className="font-semibold">{r.total}</span>
                    {!r.complete && <span className="ml-1 text-xs text-amber-600">incomplete</span>}
                  </Td>
                  <Td>
                    <Input
                      className="min-w-40 px-2 py-1"
                      aria-label={`${r.user.name} comment`}
                      value={comments[r.user.id] ?? ""}
                      onChange={(e) => setComments((c) => ({ ...c, [r.user.id]: e.target.value }))}
                    />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Certificates">
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              A certificate has a unique code and a public link anyone can use to check it. The name is copied when it is issued, so check spellings first.
              If one is wrong, revoke it and issue again.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="w-28 text-xs text-slate-600">
                Pass mark (total)
                <Input className="mt-1" inputMode="decimal" value={minTotal} onChange={(e) => setMinTotal(e.target.value)} />
              </label>
              <Button onClick={() => issue({ minTotal: Number(minTotal) })} disabled={busy || !Number.isFinite(Number(minTotal)) || minTotal.trim() === ""}>
                Issue to everyone at or above {minTotal || "…"}
              </Button>
              <Button variant="secondary" onClick={() => issue({ userIds: [...selected] })} disabled={busy || !selected.size}>
                Issue to {selected.size} selected
              </Button>
            </div>
            {revoking && (
              <ReasonPrompt
                title="Revoke this certificate"
                confirmLabel="Revoke"
                onCancel={() => setRevoking(null)}
                onSubmit={async (reason) => {
                  await adminProjectsApi.revokeCertificate(revoking, reason);
                  setRevoking(null);
                  await reload();
                }}
              />
            )}
            <Table head={["", "Student", "Total", "Certificate"]}>
              {data.items.map((r) => (
                <tr key={r.user.id}>
                  <Td>
                    <input type="checkbox" aria-label={`Select ${r.user.name}`} checked={selected.has(r.user.id)} onChange={() => toggle(r.user.id)} />
                  </Td>
                  <Td>{r.user.name}</Td>
                  <Td>{r.total}</Td>
                  <Td>
                    {r.certificate ? (
                      r.certificate.revoked ? (
                        <Badge tone="red">Revoked</Badge>
                      ) : (
                        <span className="flex flex-wrap items-center gap-2">
                          <Link href={`/certificates/${r.certificate.code}`} target="_blank" className="font-mono text-xs text-teal-700 hover:underline">
                            {r.certificate.code}
                          </Link>
                          <Button size="sm" variant="danger" onClick={() => setRevoking(r.certificate!.id)}>
                            Revoke
                          </Button>
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          </div>
        </Card>
      </div>
    </>
  );
}
