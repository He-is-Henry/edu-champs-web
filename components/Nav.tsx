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

  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]); // close the menu after navigating

  const linkClass = (href: string) =>
    cn(
      "rounded-md px-3 py-2 text-sm font-medium md:py-1.5",
      isActive(href) ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100",
    );
  const signOut = async () => {
    resetPrompt();
    await logout();
    router.replace("/login");
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-x-6 px-4 py-3">
        <Link href="/dashboard" className="text-lg font-bold tracking-tight text-teal-800">
          Edu-Champs
        </Link>

        {/* Wide screens: links inline */}
        <nav className="hidden flex-1 gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-4 md:flex">
          <TimeClock />
          <Bell />
          <span className="text-sm text-slate-600">{user?.name}</span>
          <Button variant="secondary" size="sm" onClick={signOut}>
            Log out
          </Button>
        </div>

        {/* Phones: the bell stays handy, everything else folds into a menu */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <Bell />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="rounded-md p-1.5 text-slate-700 hover:bg-slate-100"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-100 px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(l.href)}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-slate-800">{user?.name}</div>
              <TimeClock always />
            </div>
            <Button variant="secondary" size="sm" onClick={signOut}>
              Log out
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
