"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { Button, ErrorBanner, Field, Input, Select } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { useAuth } from "@/lib/auth/AuthProvider";
import { countryNames } from "@/lib/format";

function SignupForm() {
  const { signup } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const countries = useMemo(() => countryNames(), []);

  const [form, setForm] = useState({
    inviteCode: params.get("invite") ?? "",
    name: "",
    email: "",
    country: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signup(form);
      router.replace("/dashboard");
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h1 className="text-lg font-semibold">Create your account</h1>
      <ErrorBanner message={error} />
      <Field label="Invite code" hint="You got this from Edu-Champs when you were accepted.">
        <Input required value={form.inviteCode} onChange={set("inviteCode")} className="font-mono uppercase" />
      </Field>
      <Field label="Full name">
        <Input required autoComplete="name" value={form.name} onChange={set("name")} />
      </Field>
      <Field label="Email">
        <Input type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
      </Field>
      <Field label="Country" hint="Helps us see where our community is from.">
        <Select required value={form.country} onChange={set("country")}>
          <option value="">Select your country</option>
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <Field label="Password" hint="At least 8 characters.">
        <Input
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
        />
      </Field>
      <Button type="submit" loading={busy} className="w-full">
        Create account
      </Button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-teal-700 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
