"use client";

import { describeDevice, fmtDateTime, timeAgo } from "@/lib/format";
import type { AuthSession, LoginEvent, LoginEventType } from "@/lib/api/types";
import { Badge, Button, Empty, Table, Td } from "./ui";

const eventLabels: Record<LoginEventType, { label: string; tone: "green" | "red" | "amber" | "slate" | "blue" }> = {
  signup: { label: "Signed up", tone: "blue" },
  login: { label: "Logged in", tone: "green" },
  login_failed: { label: "Failed login", tone: "red" },
  logout: { label: "Logged out", tone: "slate" },
  session_revoked: { label: "Session revoked", tone: "amber" },
  password_changed: { label: "Password changed", tone: "blue" },
  password_reset: { label: "Password reset", tone: "amber" },
  email_changed: { label: "Email changed", tone: "amber" },
  account_suspended: { label: "Suspended", tone: "red" },
};

const reasonText: Record<string, string> = {
  bad_password: "wrong password",
  unknown_email: "unknown email",
  account_suspended: "account suspended",
};

export function EventsTable({ events, showUser = false }: { events: LoginEvent[]; showUser?: boolean }) {
  if (!events.length) return <Empty>No activity recorded yet.</Empty>;
  return (
    <Table head={["Event", ...(showUser ? ["User"] : []), "Where", "Device", "IP", "When"]}>
      {events.map((e) => {
        const meta = eventLabels[e.type] ?? { label: e.type, tone: "slate" as const };
        return (
          <tr key={e.id}>
            <Td>
              <Badge tone={meta.tone}>{meta.label}</Badge>
              {(e.reason || e.actor) && (
                <div className="mt-1 text-xs text-slate-500">
                  {e.reason && (reasonText[e.reason] ?? e.reason.replaceAll("_", " "))}
                  {e.actor && ` · by ${e.actor.name}`}
                </div>
              )}
            </Td>
            {showUser && <Td>{e.user ? e.user.name : <span className="text-slate-500">{e.email ?? "—"}</span>}</Td>}
            <Td>{e.location?.label ?? "—"}</Td>
            <Td>{describeDevice(e.device)}</Td>
            <Td className="font-mono text-xs">{e.ip ?? "—"}</Td>
            <Td className="whitespace-nowrap text-slate-600" >{fmtDateTime(e.createdAt)}</Td>
          </tr>
        );
      })}
    </Table>
  );
}

export function DevicesTable({
  sessions,
  onRevoke,
  busyId,
}: {
  sessions: AuthSession[];
  onRevoke?: (s: AuthSession) => void;
  busyId?: string | null;
}) {
  if (!sessions.length) return <Empty>No devices signed in.</Empty>;
  return (
    <Table head={["Device", "Location", "IP", "Last active", "Status", ""]}>
      {sessions.map((s) => {
        const active = s.active ?? !s.revokedAt;
        return (
          <tr key={s.id}>
            <Td>{describeDevice(s.device)}</Td>
            <Td>{s.location?.label ?? "—"}</Td>
            <Td className="font-mono text-xs">{s.ip ?? "—"}</Td>
            <Td className="whitespace-nowrap" >
              <span title={fmtDateTime(s.lastUsedAt)}>{timeAgo(s.lastUsedAt)}</span>
            </Td>
            <Td>
              {s.current ? (
                <Badge tone="teal">This device</Badge>
              ) : active ? (
                <Badge tone="green">Active</Badge>
              ) : (
                <Badge>Ended{s.revokedReason ? ` · ${s.revokedReason.replaceAll("_", " ")}` : ""}</Badge>
              )}
            </Td>
            <Td className="text-right">
              {onRevoke && active && !s.current && (
                <Button variant="danger" size="sm" loading={busyId === s.id} onClick={() => onRevoke(s)}>
                  Sign out
                </Button>
              )}
            </Td>
          </tr>
        );
      })}
    </Table>
  );
}
