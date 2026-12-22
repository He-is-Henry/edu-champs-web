"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "./ui";

/** Sticky reminder while an admin is previewing the student pages. */
export function ViewAsBanner() {
  const { viewAs, stopViewAs, user } = useAuth();
  const router = useRouter();
  if (!viewAs || user?.role !== "admin") return null;

  return (
    <div className="sticky top-0 z-20 border-b border-amber-300 bg-amber-100 px-4 py-2 text-sm text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <span>
          Previewing the student view as <strong>{viewAs.name}</strong>. This is read-only.
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const id = viewAs.id;
            stopViewAs();
            router.push(`/admin/users/${id}`);
          }}
        >
          Exit preview
        </Button>
      </div>
    </div>
  );
}
