// Students are in many countries, so times render in the viewer's own timezone, with the zone shown.
const dateTime = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const dateOnly = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const timeOnly = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export const fmtDateTime = (iso?: string) => (iso ? dateTime.format(new Date(iso)) : "—");
export const fmtDate = (iso?: string) => (iso ? dateOnly.format(new Date(iso)) : "—");
export const fmtTime = (iso?: string) => (iso ? timeOnly.format(new Date(iso)) : "—");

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
