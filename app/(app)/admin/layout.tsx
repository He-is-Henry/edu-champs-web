import type { ReactNode } from "react";
import { RequireAdmin } from "@/components/Guards";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RequireAdmin>{children}</RequireAdmin>;
}
