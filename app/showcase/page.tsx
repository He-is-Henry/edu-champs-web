"use client";

import { Badge, Card, Empty, ErrorBanner, PageLoader } from "@/components/ui";
import { publicProjectsApi } from "@/lib/api/projects";
import { useAsync } from "@/lib/hooks";

export default function ShowcasePage() {
  const { data, loading, error, reload } = useAsync(() => publicProjectsApi.showcase(), []);
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Student showcase</h1>
      <p className="mt-2 text-slate-600">Projects built in Edu-Champs cohorts. Each one was reviewed and approved before it appeared here.</p>
      <div className="mt-8">
        <ErrorBanner message={error} onRetry={reload} />
        {loading && !data ? (
          <PageLoader />
        ) : data?.length ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {data.map((p) => (
              <Card key={p.id} title={p.title} action={<span className="flex gap-1">{p.isFinal && <Badge tone="red">Final project</Badge>}<Badge tone="teal">{p.cohort.name}</Badge></span>}>
                <p className="whitespace-pre-line text-sm text-slate-700">{p.summary}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {p.team ? <span className="font-medium text-slate-700">{p.team}: </span> : null}
                  {p.members.join(", ")}
                </p>
                <p className="mt-3 flex flex-wrap gap-4 text-sm text-teal-700">
                  {[["Code", p.repoUrl], ["Live site", p.liveUrl], ["Video", p.videoUrl], ["Slides", p.slidesUrl]].map(
                    ([l, h]) =>
                      h && (
                        <a key={l} href={h} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          {l}
                        </a>
                      ),
                  )}
                </p>
              </Card>
            ))}
          </div>
        ) : !error ? (
          <Empty>No projects are featured yet. Check back after the first cohort presents.</Empty>
        ) : null}
      </div>
    </>
  );
}
