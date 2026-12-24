import { LandingHeader } from "@/components/marketing/LandingHeader";

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingHeader />
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
    </>
  );
}
