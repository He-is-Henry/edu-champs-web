"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/Markdown";
import { ErrorBanner, PageLoader } from "@/components/ui";
import { publicBlogApi } from "@/lib/api/projects";
import { fmtDate } from "@/lib/format";
import { useAsync } from "@/lib/hooks";

function Post() {
  const { slug, post: postSlug } = useParams<{ slug: string; post: string }>();
  const { data, loading, error, reload } = useAsync(() => publicBlogApi.get(slug, postSlug), [slug, postSlug]);
  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Post not found"} onRetry={reload} />;
  const { post, cohort } = data;
  return (
    <article>
      <Link href={`/blog/${cohort.slug}`} className="text-sm text-teal-700 hover:underline">
        {cohort.name} blog
      </Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{post.title}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {post.publishedAt ? fmtDate(post.publishedAt) : ""}
        {post.author ? ` · ${post.author}` : ""}
      </p>
      <div className="mt-8">
        <Markdown>{post.body}</Markdown>
      </div>
    </article>
  );
}

export default function BlogPostPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Post />
    </Suspense>
  );
}
