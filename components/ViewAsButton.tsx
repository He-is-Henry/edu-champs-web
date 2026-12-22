"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "./ui";

export function ViewAsButton({ userId, name, size = "sm" }: { userId: string; name: string; size?: "sm" | "md" }) {
  const { startViewAs } = useAuth();
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      size={size}
      onClick={() => {
        startViewAs(userId, name);
        router.push("/dashboard");
      }}
    >
      View as student
    </Button>
  );
}
