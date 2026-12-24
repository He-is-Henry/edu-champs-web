"use client";

import { useEffect, useState } from "react";
import { apiError } from "@/lib/api/http";
import { cohortsApi } from "@/lib/api/cohorts";
import type { ClassSession } from "@/lib/api/types";
import { fmtTime } from "@/lib/format";

/**
 * Students only get the meeting link inside the join window (10 minutes before to 20 after the start).
 * Clicking it opens the meeting and the server marks them present.
 */
export function JoinButton({ cohortId, session, isAdmin, align = "end" }: { cohortId: string; session: ClassSession; isAdmin: boolean; align?: "start" | "end" }) {
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  if (!session.hasMeetLink && !session.meetUrl) return null;
  const opens = session.joinOpensAt ? new Date(session.joinOpensAt).getTime() : 0;
  const closes = session.joinClosesAt ? new Date(session.joinClosesAt).getTime() : 0;
  const open = now >= opens && now <= closes;

  async function join() {
    setBusy(true);
    setError(null);
    // Open the tab straight away (a click handler is the only time browsers allow it), then point it at the link
    const tab = window.open("", "_blank");
    try {
      const url = await cohortsApi.join(cohortId, session.id);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (err) {
      tab?.close();
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open && !isAdmin) {
    if (now < opens) return <span className="text-xs text-slate-500">Link opens at {fmtTime(session.joinOpensAt)}</span>;
    return null;
  }
  return (
    <span className={`flex flex-col gap-1 ${align === "end" ? "items-end" : "items-start"}`}>
      <button
        onClick={join}
        disabled={busy}
        className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {busy ? "Opening…" : open ? "Join now" : "Open link"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
