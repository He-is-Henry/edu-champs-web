import { notificationsApi } from "./api/notifications";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** The browser wants the server's public key as bytes, not base64 text. */
function keyBytes(base64Url: string) {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export type EnableResult = "enabled" | "denied" | "unsupported" | "server_off";

export async function enablePush(): Promise<EnableResult> {
  if (!pushSupported()) return "unsupported";
  const config = await notificationsApi.config();
  if (!config.pushSupported || !config.publicKey) return "server_off";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(config.publicKey) }));
  // Always tell the server, even for an existing subscription: it may belong to someone who used this browser before
  await notificationsApi.subscribe(sub.toJSON());
  return "enabled";
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await notificationsApi.unsubscribe(sub.endpoint).catch(() => {});
  await sub.unsubscribe();
}

const DISMISS_KEY = "ec_notif_prompt_dismissed";
export const promptDismissed = (userId: string) => {
  try { return sessionStorage.getItem(DISMISS_KEY) === userId; } catch { return false; }
};
export const dismissPrompt = (userId: string) => {
  try { sessionStorage.setItem(DISMISS_KEY, userId); } catch { /* private mode */ }
};
/** Called on logout so the next person on a shared device is asked again */
export const resetPrompt = () => {
  try { sessionStorage.removeItem(DISMISS_KEY); } catch { /* ignore */ }
};
