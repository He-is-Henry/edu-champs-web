"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthProvider";

const button = "rounded-lg px-4 py-2 text-sm font-medium transition-colors";

/** The only client-side part of the landing page: it swaps the buttons if you're already logged in. */
export function LandingHeader() {
  const { user, loading } = useAuth();
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight text-teal-800">
          Edu-Champs
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex" aria-label="Sections">
          <a href="#how-it-works" className="hover:text-teal-800">How it works</a>
          <a href="#cohort" className="hover:text-teal-800">Current cohort</a>
          <a href="#faq" className="hover:text-teal-800">FAQ</a>
          <Link href="/showcase" className="hover:text-teal-800">Showcase</Link>
        </nav>
        <div className="flex items-center gap-2">
          {!loading && user ? (
            <Link href={user.role === "admin" ? "/admin" : "/dashboard"} className={`${button} bg-teal-700 text-white hover:bg-teal-800`}>
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className={`${button} text-slate-700 hover:bg-slate-100`}>
                Log in
              </Link>
              <Link href="/apply" className={`${button} bg-teal-700 text-white hover:bg-teal-800`}>
                Apply
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
