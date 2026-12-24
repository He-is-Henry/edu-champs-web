"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Empty, ErrorBanner, PageLoader } from "@/components/ui";
import { publicBlogApi } from "@/lib/api/projects";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function BlogList() {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, error, reload } = useAsync(() => publicBlogApi.list(slug), [slug]);
  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Blog not found"} onRetry={reload} />;
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{data.cohort.name} blog</h1>
      <div className="mt-8 space-y-8">
        {data.items.length === 0 && <Empty>No posts yet.</Empty>}
        {data.items.map((p) => (
          <article key={p.slug}>
            <Link href={`/blog/${data.cohort.slug}/${p.slug}`} className="text-xl font-semibold text-slate-900 hover:text-teal-700">
              {p.title}
            </Link>
            <p className="mt-1 text-xs text-slate-500">
              {p.publishedAt ? fmtDate(p.publishedAt) : ""}
              {p.author ? ` · ${p.author}` : ""}
            </p>
            <p className="mt-2 text-slate-600">{p.excerpt}</p>
          </article>
        ))}
      </div>
    </>
  );
}

export default function BlogPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <BlogList />
    </Suspense>
  );
}
