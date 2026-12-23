import type { Metadata } from "next";
import { LandingHeader } from "@/components/marketing/LandingHeader";

export const metadata: Metadata = {
  title: "Student showcase",
  description: "Projects built by Edu-Champs students, reviewed and approved by the team.",
  alternates: { canonical: "/showcase" },
};

export default function ShowcaseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
    </>
  );
}
