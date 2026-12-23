// Students are in many countries, so times render in the viewer's own timezone, with the zone shown.
// The timezone comes from their account (detected from the browser, and they can change it).
let displayTz: string | undefined;

export const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Called by the auth provider. Undefined means "use the browser's zone". */
export function setDisplayTimezone(tz?: string) {
  displayTz = tz || undefined;
}
export const getDisplayTimezone = () => displayTz ?? browserTimezone();

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(kind: string, tz: string | undefined, opts: Intl.DateTimeFormatOptions) {
  const key = `${kind}|${tz ?? ""}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(undefined, { ...opts, timeZone: tz });
    formatters.set(key, f);
  }
  return f;
}

const fmt = (kind: string, opts: Intl.DateTimeFormatOptions) => (iso?: string, tz = displayTz) =>
  iso ? formatter(kind, tz, opts).format(new Date(iso)) : "—";

export const fmtDateTime = fmt("dt", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
export const fmtDate = fmt("d", { day: "numeric", month: "short", year: "numeric" });
export const fmtTime = fmt("t", { hour: "numeric", minute: "2-digit" });

/** Clock text such as "21:39:05 WAT" for a given zone. */
export const fmtClock = (now: Date, tz: string) =>
  formatter("clock", tz, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZoneName: "short" }).format(now);

/** All IANA zones the browser knows, with the given ones guaranteed to be present. */
export function timezoneList(extra: (string | undefined)[] = []) {
  let zones: string[] = [];
  try {
    zones = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
  } catch {
    zones = [];
  }
  return [...new Set([...zones, ...extra.filter((z): z is string => !!z)])].sort();
}

export function timeAgo(iso?: string, now = Date.now()) {
  if (!iso) return "never";
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const units: [number, string][] = [
    [60, "minute"],
    [24, "hour"],
    [30, "day"],
    [12, "month"],
  ];
  let n = s / 60;
  for (const [size, name] of units) {
    if (n < size) return `${Math.floor(n)} ${name}${Math.floor(n) === 1 ? "" : "s"} ago`;
    n /= size;
  }
  return `${Math.floor(n)} years ago`;
}

/** "datetime-local" inputs hold local time without a zone; convert to a real ISO string. */
export const localInputToIso = (value: string) => (value ? new Date(value).toISOString() : "");

/** ISO string -> value for <input type="datetime-local"> in the browser's own zone */
export function isoToLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function describeDevice(d?: { browser?: string; os?: string; type?: string }) {
  if (!d) return "Unknown device";
  const kind = d.type && d.type !== "desktop" ? ` (${d.type})` : "";
  return `${d.browser ?? "Unknown browser"} on ${d.os ?? "unknown OS"}${kind}`;
}

let countryCache: string[] | null = null;
/** Country names from the browser's own data, so we don't ship or maintain a list. */
export function countryNames(): string[] {
  if (countryCache) return countryCache;
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const set = new Set<string>();
  const A = 65;
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 26; j++) {
      const code = String.fromCharCode(A + i, A + j);
      let name: string | undefined;
      try {
        name = names.of(code);
      } catch {
        continue;
      }
      if (name && name !== code && !/^Unknown/i.test(name)) set.add(name);
    }
  }
  countryCache = [...set].sort((a, b) => a.localeCompare(b));
  return countryCache;
}
