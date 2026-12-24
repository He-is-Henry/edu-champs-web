"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { notificationsApi } from "@/lib/api/notifications";
import { resetPrompt } from "@/lib/push";
import { useAuth } from "@/lib/auth/AuthProvider";
import { TimeClock } from "./TimeClock";
import { Button, cn } from "./ui";

function Bell() {
  const { user, viewAs } = useAuth();
  const [unread, setUnread] = useState(0);
  const id = user?.id;
  useEffect(() => {
    if (!id || viewAs) return;
    let live = true;
    const poll = () => {
      if (document.hidden) return;
      notificationsApi.list(1).then((r) => live && setUnread(r.unread)).catch(() => undefined);
    };
    poll();
    const t = setInterval(poll, 60_000);
    window.addEventListener("focus", poll);
    return () => {
      live = false;
      clearInterval(t);
      window.removeEventListener("focus", poll);
    };
  }, [id, viewAs]);
  return (
    <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative rounded-md p-1.5 text-slate-600 hover:bg-slate-100">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </svg>
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

export function Nav() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/profile", label: "Profile" },
    ...(user?.role === "admin"
      ? [
          { href: "/admin", label: "Admin" },
          { href: "/admin/cohorts", label: "Cohorts" },
          { href: "/admin/users", label: "Users" },
        ]
      : []),
  ];

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/dashboard" className="text-lg font-bold tracking-tight text-teal-800">
          Edu-Champs
        </Link>
        <nav className="flex flex-1 flex-wrap gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                isActive(l.href) ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <TimeClock />
          <Bell />
          <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              resetPrompt();
              await logout();
              router.replace("/login");
            }}
          >
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
