"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { PageLoader } from "./ui";

/** Wraps pages that need a logged-in user. Sends visitors to /login and remembers where they were going. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Read the URL here (not via usePathname) so protected pages can still be prerendered
    if (!loading && !user) {
      const here = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [loading, user, router]);

  if (loading || !user) return <PageLoader />;
  return <>{children}</>;
}

/** The server enforces admin access too; this only keeps students out of pages that would just show errors. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== "admin") router.replace("/dashboard");
  }, [user, router]);

  if (!user || user.role !== "admin") return <PageLoader />;
  return <>{children}</>;
}
