"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Button, ErrorBanner, Field, Input } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { useAuth } from "@/lib/auth/AuthProvider";

// Only follow relative in-app paths so ?next= can't be used to bounce people to another site
const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : null);

function LoginForm() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(safeNext(params.get("next")) ?? "/dashboard");
  }, [loading, user, router, params]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const u = await login(email, password);
      if (u.mustChangePassword) router.replace("/profile?changePassword=1");
      else router.replace(safeNext(params.get("next")) ?? (u.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h1 className="text-lg font-semibold">Log in</h1>
      <ErrorBanner message={error} />
      <Field label="Email">
        <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <Input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={busy} className="w-full">
        Log in
      </Button>
      <p className="text-center text-sm text-slate-600">
        New here?{" "}
        <Link href="/signup" className="font-medium text-teal-700 hover:underline">
          Sign up with an invite code
        </Link>
      </p>
      <p className="text-center text-xs text-slate-500">Forgot your password? Ask an Edu-Champs admin to reset it.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
