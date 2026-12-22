import { describe, expect, it } from "vitest";
import { countryNames, describeDevice, localInputToIso, timeAgo } from "@/lib/format";

describe("timeAgo", () => {
  const now = new Date("2026-12-22T12:00:00Z").getTime();
  it("handles recent, minutes, hours and days", () => {
    expect(timeAgo("2026-12-22T11:59:40Z", now)).toBe("just now");
    expect(timeAgo("2026-12-22T11:55:00Z", now)).toBe("5 minutes ago");
    expect(timeAgo("2026-12-22T11:00:00Z", now)).toBe("1 hour ago");
    expect(timeAgo("2026-12-20T12:00:00Z", now)).toBe("2 days ago");
  });
  it("says never for missing dates", () => expect(timeAgo(undefined, now)).toBe("never"));
});

describe("describeDevice", () => {
  it("formats browser and OS and flags non-desktop devices", () => {
    expect(describeDevice({ browser: "Chrome 124", os: "Windows 10", type: "desktop" })).toBe("Chrome 124 on Windows 10");
    expect(describeDevice({ browser: "Safari 17", os: "iOS 17.4", type: "mobile" })).toBe("Safari 17 on iOS 17.4 (mobile)");
    expect(describeDevice(undefined)).toBe("Unknown device");
  });
});

describe("countryNames", () => {
  it("includes real countries, sorted, without placeholders", () => {
    const names = countryNames();
    expect(names).toContain("Nigeria");
    expect(names).toContain("Ghana");
    expect(names.length).toBeGreaterThan(150);
    expect(names.some((n) => /^Unknown/i.test(n))).toBe(false);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
  });
});

describe("localInputToIso", () => {
  it("returns an ISO string for datetime-local values and empty for blanks", () => {
    expect(localInputToIso("2026-12-22T19:00")).toMatch(/^2026-12-22T\d{2}:00:00\.000Z$/);
    expect(localInputToIso("")).toBe("");
  });
});

describe("timezone display", () => {
  it("renders the same instant in the chosen zone", async () => {
    const { fmtTime, setDisplayTimezone, fmtClock, timezoneList } = await import("@/lib/format");
    const iso = "2026-12-22T12:00:00Z";
    setDisplayTimezone("Africa/Lagos");
    const lagos = fmtTime(iso);
    setDisplayTimezone("Asia/Tokyo");
    const tokyo = fmtTime(iso);
    expect(lagos).not.toBe(tokyo);
    expect(lagos).toMatch(/1:00/);
    expect(tokyo).toMatch(/9:00/);
    setDisplayTimezone(undefined);
    expect(fmtClock(new Date(iso), "Africa/Lagos")).toMatch(/^13:00:00/);
    expect(timezoneList(["Custom/Zone"])).toContain("Custom/Zone");
  });
});
