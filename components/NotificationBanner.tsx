"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { enablePush } from "@/lib/push";
import { useDeviceStatus } from "./NotificationDevice";

const key = (userId: string) => `ec_notif_banner_dismissed:${userId}`;

/**
 * A slim bar at the top while this device isn't set up. Dismissing it is remembered per person
 * on this browser (localStorage), so a different user on a shared device still sees it.
 */
export function NotificationBanner() {
  const { user, viewAs } = useAuth();
  const { state, refresh } = useDeviceStatus();
  const [dismissed, setDismissed] = useState(true); // hidden until we've read storage
  const [busy, setBusy] = useState(false);
  const id = user?.id;

  useEffect(() => {
    if (!id) return;
    try {
      setDismissed(localStorage.getItem(key(id)) === "1");
    } catch {
      setDismissed(false);
    }
  }, [id]);

  if (!id || viewAs || dismissed) return null;
  if (state !== "off" && state !== "denied") return null; // on, loading, unsupported or server off: nothing useful to press

  return (
    <div className="border-b border-teal-200 bg-teal-50 text-sm text-teal-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="flex-1">
          {state === "off"
            ? "Get reminders for sessions, quizzes and deadlines on this device."
            : "Notifications are blocked for this site. See how to allow them."}
        </span>
        {state === "off" && (
          <button
            type="button"
            disabled={busy}
            className="rounded-md bg-teal-700 px-3 py-1 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            onClick={async () => {
              setBusy(true);
              try {
                await enablePush();
              } finally {
                setBusy(false);
                refresh();
              }
            }}
          >
            Turn on
          </button>
        )}
        <Link href="/profile#notifications" className="font-medium underline">
          {state === "off" ? "Options" : "How"}
        </Link>
        <button
          type="button"
          aria-label="Dismiss"
          className="rounded px-2 text-lg leading-none text-teal-800 hover:bg-teal-100"
          onClick={() => {
            try {
              localStorage.setItem(key(id), "1");
            } catch {
              /* private mode: it will simply come back next time */
            }
            setDismissed(true);
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
