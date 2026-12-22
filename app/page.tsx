import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/marketing/LandingHeader";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

// Placeholder copy: edit freely. Everything here is plain server-rendered HTML so search engines can read it.
export const metadata: Metadata = {
  title: { absolute: "Edu-Champs: learn to code by building real projects in a team" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const steps = [
  {
    n: "01",
    title: "Learn what your project needs",
    body: "Short live sessions explain the key concepts. Every session is recorded, and we point you to the official docs so you learn to look things up yourself.",
  },
  {
    n: "02",
    title: "Build it with a team",
    body: "You join a small team with one project. Clear step-by-step requirements and hints tell you what to build. You work out how.",
  },
  {
    n: "03",
    title: "Show your work",
    body: "Present your project, push it to GitHub and deploy it. Each cohort you finish is recorded on your Edu-Champs profile.",
  },
];

const projects = [
  "Digital Christmas wish cards",
  "Gift spinboard",
  "Chat Santa",
  "Digital clock",
  "New Year counter",
  "Wall clock",
];

const skills = ["HTML", "CSS", "JavaScript", "Git & GitHub", "Debugging", "Teamwork"];

const faqs = [
  {
    q: "Do I need coding experience?",
    a: "Beginners are welcome. Each cohort is beginner-friendly, so you learn the fundamental concepts needed to build real projects.",
  },
  {
    q: "How do I join a cohort?",
    a: "Cohorts open for applications from time to time. Once you are accepted you receive an invite code, which you use to create your Edu-Champs account.",
  },
  {
    q: "Are the sessions live?",
    a: "Yes. Live sessions run online, and recordings are shared for anyone who can't attend.",
  },
  {
    q: "What will I have at the end?",
    a: "A working knowledge of web development, a GitHub repository, a deployed app where possible, and a record of the cohort on your profile.",
  },
  {
    q: "Who is Edu-Champs for?",
    a: "Students, graduates and career-switchers who want hands-on practice building real things with other learners.",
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
                Learn to build real things, <span className="text-teal-700">together.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-slate-600">
                Edu-Champs is a project-based coding programme. Join a cohort, learn what your project needs, build it with a
                team and finish with work you can show.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className="rounded-lg bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800">
                  Join with an invite code
                </Link>
                <Link href="/login" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-50">
                  Log in
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                <li>✓ Beginners welcome</li>
                <li>✓ Team projects</li>
                <li>✓ Live online sessions</li>
              </ul>
            </div>

            <div aria-hidden className="rounded-2xl bg-slate-900 p-5 font-mono text-sm leading-relaxed text-slate-200 shadow-xl">
              <div className="mb-3 flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <p><span className="text-teal-300">const</span> team = <span className="text-teal-300">new</span> Team(<span className="text-amber-300">&quot;you + friends&quot;</span>);</p>
              <p><span className="text-teal-300">const</span> project = team.<span className="text-sky-300">choose</span>();</p>
              <p className="mt-2 text-slate-500">{"// learn the idea, then build it"}</p>
              <p><span className="text-teal-300">while</span> (learning) {"{"}</p>
              <p className="pl-4">team.<span className="text-sky-300">build</span>(project);</p>
              <p>{"}"}</p>
              <p className="mt-2">team.<span className="text-sky-300">ship</span>(); <span className="text-slate-500">{"// 🚀"}</span></p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight">How Edu-Champs works</h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            You learn how to think through a problem, not just what to type. That is what makes the skills stick.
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
                Two sprints, six practical projects. Work in a team to build something you can show, from digital wish cards to
                a gift spinboard, a Chat Santa experience, a digital clock, a New Year counter and a wall clock.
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
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-widest text-teal-300">What you&apos;ll build</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {projects.map((p) => (
                  <li key={p} className="rounded-lg bg-white/10 px-4 py-3 text-sm">{p}</li>
                ))}
              </ul>
              <h3 className="mt-6 text-sm font-semibold uppercase tracking-widest text-teal-300">What you&apos;ll practise</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <li key={s} className="rounded-full border border-teal-300/40 px-3 py-1 text-sm">{s}</li>
                ))}
              </ul>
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
            <h2 className="text-3xl font-bold tracking-tight">Ready to build something?</h2>
            <p className="mt-3 text-slate-600">Got an invite code from Edu-Champs? Create your account and join your cohort.</p>
            <Link href="/signup" className="mt-6 inline-block rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800">
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500">
          <span>© Edu-Champs. Learn. Build. Collaborate.</span>
          <nav className="flex gap-4" aria-label="Account">
            <Link href="/login" className="hover:text-teal-800">Log in</Link>
            <Link href="/signup" className="hover:text-teal-800">Sign up</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
