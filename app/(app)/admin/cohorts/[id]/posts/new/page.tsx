"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { PageHeader } from "@/components/ui";
import { adminBlogApi } from "@/lib/api/projects";

export default function NewPostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  return (
    <>
      <PageHeader
        title="New blog post"
        subtitle={
          <Link href={`/admin/cohorts/${id}`} className="text-teal-700 hover:underline">
            Back to cohort
          </Link>
        }
      />
      <PostEditor
        initial={{ title: "", body: "", published: false }}
        submitLabel="Create post"
        onSubmit={async (v) => {
          const post = await adminBlogApi.create(id, v);
          router.push(`/admin/posts/${post.id}`);
        }}
      />
    </>
  );
}
