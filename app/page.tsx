import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/marketing/LandingHeader";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// Placeholder copy: edit freely. Everything here is plain server-rendered HTML so search engines can read it.
export const metadata: Metadata = {
  title: { absolute: "Edu-Champs: learn together, one cohort at a time" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const steps = [
  {
    n: "01",
    title: "Apply",
    body: "Create your Edu-Champs account, pick an open cohort and send a short application.",
  },
  {
    n: "02",
    title: "Join your cohort",
    body: "Once accepted you see the cohort schedule, your team, the live sessions and the recordings, and the other people in your cohort.",
  },
  {
    n: "03",
    title: "Take part and keep the record",
    body: "Attend the sessions and work with your team. Every cohort you take part in is recorded on your Edu-Champs profile.",
  },
];

const faqs = [
  {
    q: "How do I join a cohort?",
    a: "Create an account, open the Apply page, choose a cohort that is accepting applications and send the short form. Our team reviews each application. When you are accepted you are added to the cohort and receive your student ID.",
  },
  {
    q: "Do I need an account to apply?",
    a: "Yes, but anyone can create one at any time, with or without a cohort code. Applications are tied to your account so we always know who applied.",
  },
  {
    q: "I was given an invite code. What do I do with it?",
    a: "Enter it when you create your account, or on your dashboard if you already have one. It adds you straight to that cohort.",
  },
  {
    q: "Are the sessions live?",
    a: "Yes. Live sessions run online, and recordings are shared for anyone who can't attend.",
  },
  {
    q: "Can I take part in more than one cohort?",
    a: "Yes. Your profile keeps a record of every cohort you have been part of.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <LandingHeader />

      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-teal-50 to-slate-50">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-teal-700">Learn · Build · Collaborate</p>
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Learn together, <span className="text-teal-700">one cohort at a time.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-slate-600">
                Edu-Champs runs structured cohorts with a clear schedule, live online sessions, teams and a record of your
                progress. Apply to a cohort that is open and join it when you are accepted.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/apply" className="rounded-lg bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800">
                  Apply to a cohort
                </Link>
                <Link href="/login" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-50">
                  Log in
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                <li>✓ Structured cohorts</li>
                <li>✓ Live online sessions</li>
                <li>✓ Recordings shared</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-teal-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Open for applications</h2>
              <p className="mt-2 text-slate-600">
                See which cohorts are accepting applications right now. You apply with your Edu-Champs account, and you can create one in a minute.
              </p>
              <Link href="/apply" className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800">
                See open cohorts
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight">How Edu-Champs works</h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            Every cohort follows the same simple path, from application to a record on your profile.
          </p>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-sm font-semibold text-teal-700">{s.n}</div>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-slate-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Current cohort */}
        <section id="cohort" className="scroll-mt-16 bg-teal-900 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">Current cohort</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Edu-Champs 5.0: Christmas-to-New-Year Hackathon</h2>
              <p className="mt-4 text-teal-50/90">
                A two-sprint cohort running over the Christmas and New Year period, with live sessions, teams and a published
                schedule.
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-teal-300">Sprint 1: Christmas Build</dt>
                  <dd className="font-medium">21 – 24 December 2026</dd>
                </div>
                <div>
                  <dt className="text-teal-300">Sprint 2: New Year Countdown</dt>
                  <dd className="font-medium">28 – 31 December 2026</dd>
                </div>
              </dl>
            </div>
            <div className="flex items-center">
              <div>
                <p className="text-teal-50/90">Check whether this cohort is still taking applications.</p>
                <Link href="/apply" className="mt-4 inline-block rounded-lg bg-white px-5 py-3 font-medium text-teal-900 hover:bg-teal-50">
                  Apply
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight">Questions</h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {faqs.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {f.q}
                  <span className="ml-4 text-teal-700 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-gradient-to-b from-slate-50 to-teal-50">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center">
            <h2 className="text-3xl font-bold tracking-tight">Ready to join a cohort?</h2>
            <p className="mt-3 text-slate-600">See which cohorts are open and send your application.</p>
            <Link href="/apply" className="mt-6 inline-block rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800">
              Apply now
            </Link>
            <p className="mt-4 text-sm text-slate-600">
              Just want an account first?{" "}
              <Link href="/signup" className="font-medium text-teal-700 hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500">
          <span>© Edu-Champs. Learn. Build. Collaborate.</span>
          <nav className="flex gap-4" aria-label="Account">
            <Link href="/login" className="hover:text-teal-800">Log in</Link>
            <Link href="/apply" className="hover:text-teal-800">Apply</Link>
            <Link href="/showcase" className="hover:text-teal-800">Showcase</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
