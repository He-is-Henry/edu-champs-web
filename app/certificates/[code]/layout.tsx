import type { Metadata } from "next";

// A certificate is a personal record: keep it out of search results
export const metadata: Metadata = { title: "Certificate", robots: { index: false, follow: false } };

export default function CertificateLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-4xl px-4 py-8 print:max-w-none print:p-0">{children}</main>;
}
