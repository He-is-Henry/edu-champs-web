import type { Metadata } from "next";
import { LandingHeader } from "@/components/marketing/LandingHeader";

export const metadata: Metadata = {
  title: "Apply to a cohort",
  description: "See which Edu-Champs cohorts are open and apply with your Edu-Champs account.",
  alternates: { canonical: "/apply" },
};

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
    </>
  );
}
