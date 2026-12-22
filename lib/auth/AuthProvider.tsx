"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi } from "@/lib/api/auth";
import { getViewAs, setAccessToken, setAuthFailureHandler, setViewAs, type ViewAs } from "@/lib/api/http";
import type { Enrollment, User } from "@/lib/api/types";
import { browserTimezone, setDisplayTimezone } from "@/lib/format";

interface AuthState {
  user: User | null;
  enrollments: Enrollment[];
  /** true until we know whether the visitor has a valid session */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (body: Parameters<typeof authApi.signup>[0]) => Promise<User>;
  logout: () => Promise<void>;
  /** re-fetch /me, e.g. after joining a cohort */
  reload: () => Promise<void>;
  /** Admin-only read-only preview of the student pages as another person */
  viewAs: ViewAs | null;
  startViewAs: (id: string, name: string) => void;
  stopViewAs: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewAs, setViewAsState] = useState<ViewAs | null>(null);

  const reload = useCallback(async () => {
    const me = await authApi.me();
    let current = me.user;
    // First time we see this account without a timezone: save the one the browser reports.
    // The user can correct it on their profile.
    if (!current.timezone && me.user.role !== undefined) {
      try {
        current = await authApi.updateProfile({ timezone: browserTimezone() });
      } catch {
        /* not critical: times still show in the browser's zone */
      }
    }
    setUser(current);
    setEnrollments(me.enrollments);
  }, []);

  // Times everywhere follow the account's timezone
  setDisplayTimezone(user?.timezone);

  const clear = useCallback(() => {
    setViewAs(null);
    setViewAsState(null);
    setAccessToken(null);
    setUser(null);
    setEnrollments([]);
  }, []);

  // Pick up a preview that was running before a reload (read after mount to avoid hydration mismatch)
  useEffect(() => setViewAsState(getViewAs()), []);

  // On first load, try to restore the session from the refresh cookie
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await authApi.restore();
      if (session && !cancelled) await reload().catch(clear);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [reload, clear]);

  // If a request discovers the session is dead (revoked, suspended, expired), drop to logged-out
  useEffect(() => {
    setAuthFailureHandler(clear);
    return () => setAuthFailureHandler(null);
  }, [clear]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      enrollments,
      loading,
      reload,
      viewAs,
      startViewAs(id, name) {
        setViewAs({ id, name });
        setViewAsState({ id, name });
      },
      stopViewAs() {
        setViewAs(null);
        setViewAsState(null);
      },
      async login(email, password) {
        const res = await authApi.login({ email, password });
        setUser(res.user);
        await reload();
        return res.user;
      },
      async signup(body) {
        const res = await authApi.signup(body);
        setUser(res.user);
        await reload();
        return res.user;
      },
      async logout() {
        await authApi.logout().catch(() => undefined);
        clear();
      },
    }),
    [user, enrollments, loading, reload, clear, viewAs],
  );

  // Changing the timezone remounts the page tree so every time on screen is re-rendered in the new zone
  return (
    <AuthContext.Provider value={value}>
      <Fragment key={user?.timezone ?? ""}>{children}</Fragment>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
