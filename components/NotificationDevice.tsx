"use client";

import { useCallback, useEffect, useState } from "react";
import { apiError } from "@/lib/api/http";
import { notificationsApi } from "@/lib/api/notifications";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useInstall } from "@/lib/pwa";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push";
import { Button, Card, ErrorBanner, Notice } from "./ui";

export type DeviceState = "loading" | "on" | "off" | "denied" | "unsupported" | "server_off";

/** Where this device stands with push notifications. */
export function useDeviceStatus() {
  const [state, setState] = useState<DeviceState>("loading");
  const refresh = useCallback(async () => {
    try {
      const config = await notificationsApi.config();
      if (!config.pushSupported) return setState("server_off");
      if (!pushSupported()) return setState("unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const sub = await currentSubscription();
      setState(sub && Notification.permission === "granted" ? "on" : "off");
    } catch {
      setState("loading"); // unknown: say nothing rather than nag wrongly
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { state, refresh };
}

/** Plain steps for each situation where the browser won't just ask. */
export function HowTo({ state }: { state: DeviceState }) {
  const install = useInstall();
  const { user } = useAuth();
  if (state === "denied")
    return (
      <Notice tone="amber">
        Notifications are blocked for this site. Click the padlock (or the site-settings icon) next to the address, set Notifications to
        Allow, then reload. On a phone: browser or app settings, Site settings, Notifications.
      </Notice>
    );
  if (state === "unsupported")
    return (
      <Notice tone="amber">
        {install.needsManualSteps
          ? "On iPhone and iPad: tap Share, then “Add to Home Screen”, open Edu-Champs from your home screen, and turn notifications on there. (Safari tabs can't receive them.)"
          : "This browser can't receive push notifications. Use a recent Chrome, Edge, Firefox or Safari, or install the app. You'll still see everything in your inbox."}
      </Notice>
    );
  if (state === "server_off")
    return (
      <Notice tone="amber">
        {user?.role === "admin"
          ? "Push isn't configured on the server: set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (run npm run vapid) and restart the API. The inbox works meanwhile."
          : "Push notifications aren't available right now. You'll still see everything in your inbox."}
      </Notice>
    );
  return null;
}

export function DeviceCard({ title = "This device" }: { title?: string }) {
  const install = useInstall();
  const { state, refresh } = useDeviceStatus();
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  return (
    <Card title={title}>
      {state === "loading" && <p className="text-sm text-slate-500">Checking…</p>}
      {state === "on" && (
        <div className="space-y-3">
          <Notice>Notifications are on for this device.</Notice>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={busy}
              onClick={() => run(async () => { await notificationsApi.test(); setInfo("Test sent. It should arrive in a few seconds."); })}
            >
              Send a test
            </Button>
            <Button variant="secondary" size="sm" loading={busy} onClick={() => run(disablePush)}>
              Turn off on this device
            </Button>
          </div>
        </div>
      )}
      {state === "off" && (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">This device isn&apos;t set up yet. Only turn this on if the device is yours.</p>
          <Button
            loading={busy}
            onClick={() =>
              run(async () => {
                const r = await enablePush();
                if (r === "denied") setError("Blocked. Allow notifications for this site in your browser settings, then try again.");
              })
            }
          >
            Turn on notifications
          </Button>
        </div>
      )}
      <HowTo state={state} />
      <div className="mt-3 space-y-2">
        {info && <Notice>{info}</Notice>}
        <ErrorBanner message={error} />
      </div>

      {!install.installed && (install.canPrompt || install.needsManualSteps) && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="text-sm font-medium text-slate-900">Install the app</div>
          <p className="mt-1 text-sm text-slate-600">Add Edu-Champs to your home screen for quicker access.</p>
          {install.canPrompt && (
            <Button className="mt-2" size="sm" variant="secondary" onClick={install.install}>
              Install
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
