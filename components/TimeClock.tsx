"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fmtClock, getDisplayTimezone } from "@/lib/format";
import { ORG_TIMEZONE } from "@/lib/site";

/** Edu-Champs time (always Lagos) plus the viewer's own time when it differs. Starts empty to avoid hydration mismatch. */
export function TimeClock({ always = false }: { always?: boolean }) {
  const { user } = useAuth();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!now) return null;
  const mine = user?.timezone ?? getDisplayTimezone();
  return (
    <div className={`text-xs leading-tight text-slate-600 ${always ? "" : "hidden text-right lg:block"}`} title={`Your timezone: ${mine}`}>
      <div>
        <span className="text-slate-400">Edu-Champs </span>
        <span className="font-mono font-medium tabular-nums text-slate-800">{fmtClock(now, ORG_TIMEZONE)}</span>
      </div>
      {mine !== ORG_TIMEZONE && (
        <div>
          <span className="text-slate-400">You </span>
          <span className="font-mono font-medium tabular-nums text-slate-800">{fmtClock(now, mine)}</span>
        </div>
      )}
    </div>
  );
}
