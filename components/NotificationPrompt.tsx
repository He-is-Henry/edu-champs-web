"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { notificationsApi } from "@/lib/api/notifications";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useInstall } from "@/lib/pwa";
import { currentSubscription, dismissPrompt, enablePush, promptDismissed, pushSupported } from "@/lib/push";
import { Button } from "./ui";

/**
 * Shown on every login (until dismissed in this browser session) when this device
 * isn't set up for notifications. Devices may be shared, so a one-time "never again" would be wrong.
 */
export function NotificationPrompt() {
  const { user, viewAs } = useAuth();
  const install = useInstall();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const userId = user?.id;
  const preview = !!viewAs;

  useEffect(() => {
    if (!userId || preview || promptDismissed(userId)) return;
    let cancelled = false;
    (async () => {
      try {
        const config = await notificationsApi.config();
        if (!config.pushSupported) return; // server can't send pushes: nothing to ask for
        if (!pushSupported()) {
          if (!cancelled) setOpen(true); // e.g. iPhone in a normal tab: needs the installed app
          return;
        }
        const sub = await currentSubscription();
        const on = Notification.permission === "granted" && !!sub;
        if (!on && !cancelled) setOpen(true);
        if (on) await enablePush(); // re-attach this device to whoever is logged in now
      } catch {
        /* never block the app over this */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, preview]);

  if (!open || !userId) return null;
  const close = () => {
    dismissPrompt(userId);
    setOpen(false);
  };
  const unsupported = !pushSupported();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-labelledby="np-title">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="np-title" className="text-lg font-semibold text-slate-900">Don&apos;t miss a class or a deadline</h2>
        <p className="mt-2 text-sm text-slate-600">
          Turn on notifications on this device and we&apos;ll remind you before sessions start, when quizzes and
          assignments open or are about to close, and when your grades are out.
        </p>
        {unsupported ? (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {install.needsManualSteps
              ? "On iPhone and iPad, tap Share, then “Add to Home Screen”, open Edu-Champs from your home screen, and turn notifications on there."
              : "This browser can't receive notifications. Try Chrome, Edge, Firefox or Safari, or install the app."}
          </p>
        ) : (
          msg && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>
        )}
        <p className="mt-3 text-xs text-slate-500">Sharing this device? Only turn them on if it&apos;s yours — you can switch off any time in Notifications.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {!unsupported && (
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true);
                setMsg(null);
                try {
                  const r = await enablePush();
                  if (r === "enabled") return close();
                  setMsg(
                    r === "denied"
                      ? "Notifications are blocked for this site. Allow them in your browser's site settings, then try again."
                      : "Notifications aren't available right now.",
                  );
                } catch {
                  setMsg("Something went wrong. Try again from the Notifications page.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Turn on
            </Button>
          )}
          <Link href="/notifications" onClick={close} className="inline-flex items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Choose what I get
          </Link>
          <Button variant="secondary" onClick={close}>
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}
