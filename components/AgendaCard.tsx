"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { agendaApi } from "@/lib/api/projects";
import type { AgendaItem, AgendaType } from "@/lib/api/types";
import { fmtTime, getDisplayTimezone } from "@/lib/format";
import { useAsync } from "@/lib/hooks";
import { Badge, Card, Empty, ErrorBanner } from "./ui";

const TYPE: Record<AgendaType, { label: string; tone: "blue" | "amber" | "teal" | "red" | "green"; dot: string }> = {
  session: { label: "Session", tone: "blue", dot: "bg-sky-500" },
  quiz: { label: "Quiz", tone: "amber", dot: "bg-amber-500" },
  project: { label: "Project", tone: "teal", dot: "bg-teal-600" },
  final_project: { label: "Final project", tone: "red", dot: "bg-red-500" },
  assignment: { label: "Assignment", tone: "green", dot: "bg-emerald-500" },
};

/** yyyy-mm-dd of an instant, in the person's display timezone */
const dayKey = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: getDisplayTimezone(), year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

const dayLabel = (key: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));

function Row({ it }: { it: AgendaItem }) {
  const t = TYPE[it.type];
  return (
    <li>
      <Link href={it.url} className={`flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 ${it.done ? "opacity-60" : ""}`}>
        <Badge tone={t.tone}>{t.label}</Badge>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-medium text-slate-900 ${it.done ? "line-through" : ""}`}>{it.title}</span>
          <span className="block text-xs text-slate-500">
            {it.label} · {fmtTime(it.at)} · {it.cohort.name}
            {it.done && " · done"}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function AgendaCard() {
  const agenda = useAsync(() => agendaApi.get(), []);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const items = useMemo(() => agenda.data?.items ?? [], [agenda.data]);
  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>();
    for (const it of items) {
      const k = dayKey(it.at);
      map.set(k, [...(map.get(k) ?? []), it]);
    }
    return map;
  }, [items]);

  const todayKey = dayKey(new Date());
  const view = month ?? { y: Number(todayKey.slice(0, 4)), m: Number(todayKey.slice(5, 7)) - 1 };
  const first = new Date(Date.UTC(view.y, view.m, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => (i >= lead && i < lead + days ? i - lead + 1 : null));
  const keyOf = (d: number) => `${view.y}-${String(view.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const shift = (n: number) => {
    const d = new Date(Date.UTC(view.y, view.m + n, 1));
    setMonth({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
    setPicked(null);
  };

  const shownDays = picked ? [[picked, byDay.get(picked) ?? []] as const] : [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  const undated = agenda.data?.undated ?? [];

  return (
    <Card title="Coming up">
      <ErrorBanner message={agenda.error} onRetry={agenda.reload} />
      {agenda.loading && !agenda.data ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <button type="button" onClick={() => shift(-1)} className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100" aria-label="Previous month">‹</button>
              <div className="text-sm font-semibold">
                {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(first)}
              </div>
              <button type="button" onClick={() => shift(1)} className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100" aria-label="Next month">›</button>
            </div>
            <div className="grid grid-cols-7 text-center text-[11px] text-slate-400">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {cells.map((d, i) => {
                if (!d) return <div key={i} />;
                const k = keyOf(d);
                const list = byDay.get(k) ?? [];
                const types = [...new Set(list.filter((x) => !x.done).map((x) => x.type))].slice(0, 3);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPicked(picked === k ? null : k)}
                    className={`flex h-10 flex-col items-center justify-center rounded-md text-sm ${
                      picked === k ? "bg-teal-600 text-white" : k === todayKey ? "bg-teal-50 font-semibold text-teal-800" : "hover:bg-slate-100"
                    }`}
                  >
                    {d}
                    <span className="mt-0.5 flex h-1.5 gap-0.5">
                      {types.map((t) => <span key={t} className={`h-1.5 w-1.5 rounded-full ${picked === k ? "bg-white" : TYPE[t].dot}`} />)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
              {Object.values(TYPE).map((t) => (
                <span key={t.label} className="flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${t.dot}`} />{t.label}</span>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            {picked && (
              <button type="button" onClick={() => setPicked(null)} className="mb-2 text-xs font-medium text-teal-700 hover:underline">
                Show everything
              </button>
            )}
            {!shownDays.length || (!picked && !items.length) ? (
              <Empty>{picked ? "Nothing on this day." : "Nothing due in the next two months."}</Empty>
            ) : (
              <div className="space-y-3">
                {shownDays.map(([k, list]) => (
                  <div key={k}>
                    <div className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {k === todayKey ? "Today" : dayLabel(k)}
                    </div>
                    {list.length ? <ul>{list.map((it) => <Row key={`${it.type}${it.id}`} it={it} />)}</ul> : <Empty>Nothing on this day.</Empty>}
                  </div>
                ))}
              </div>
            )}
            {!picked && undated.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">No deadline yet</div>
                <ul>{undated.map((it) => <Row key={`${it.type}${it.id}`} it={it} />)}</ul>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
