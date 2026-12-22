"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Avatar } from "@/components/Avatar";
import { Badge, Card, Empty, ErrorBanner, PageLoader } from "@/components/ui";
import { profilesApi } from "@/lib/api/profiles";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

export default function MemberProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user, viewAs } = useAuth();
  const router = useRouter();
  const { data, loading, error, reload } = useAsync(() => profilesApi.get(id), [id, viewAs?.id]);

  // Your own profile has more on it (devices, password), so send people there
  useEffect(() => {
    if (user && id === user.id && !viewAs) router.replace("/profile");
  }, [user, id, viewAs, router]);

  if (loading && !data) return <PageLoader />;
  if (!data) return <ErrorBanner message={error ?? "Profile not found"} onRetry={reload} />;

  return (
    <>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={data.name} className="h-16 w-16 text-xl" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{data.name}</h1>
          <p className="text-sm text-slate-600">
            {data.country ?? "Country not set"} · Member since {fmtDate(data.memberSince)}
          </p>
        </div>
      </div>

      <Card title="Edu-Champs record">
        {data.cohorts.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.cohorts.map((c) => (
              <li key={c.id} className="rounded-lg border border-teal-100 bg-teal-50/50 p-3">
                <div className="font-medium text-teal-900">{c.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <Badge tone={c.status === "completed" ? "green" : "teal"}>
                    {c.status === "completed" ? "Completed" : "Participant"}
                  </Badge>
                  <span>Joined {fmtDate(c.joinedAt)}</span>
                  {c.team && <span>· {c.team}</span>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No cohorts yet.</Empty>
        )}
      </Card>

      <button onClick={() => router.back()} className="mt-6 text-sm text-slate-600 hover:underline">
        ← Back
      </button>
    </>
  );
}
