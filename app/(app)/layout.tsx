import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/Guards";
import { Nav } from "@/components/Nav";
import { NotificationBanner } from "@/components/NotificationBanner";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { ViewAsBanner } from "@/components/ViewAsBanner";

// Private pages: keep them out of search results
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <ViewAsBanner />
      <Nav />
      <NotificationBanner />
      <NotificationPrompt />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </RequireAuth>
  );
}
