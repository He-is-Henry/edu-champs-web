"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PostEditor } from "@/components/admin/PostEditor";
import { Button, ErrorBanner, Notice, PageHeader, PageLoader } from "@/components/ui";
import { adminBlogApi } from "@/lib/api/projects";
import { useAsync } from "@/lib/hooks";

export default function EditPostPage() {
  const { pid } = useParams<{ pid: string }>();
  const router = useRouter();
  const { data, loading, error, reload } = useAsync(() => adminBlogApi.get(pid), [pid]);
  const [saved, setSaved] = useState(false);
  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBanner message={error ?? "Not found"} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title={data.title}
        subtitle={
          <Link href={`/admin/cohorts/${data.cohort}`} className="text-teal-700 hover:underline">
            Back to cohort
          </Link>
        }
        action={
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if (!window.confirm("Delete this post for good?")) return;
              await adminBlogApi.remove(pid);
              router.push(`/admin/cohorts/${data.cohort}`);
            }}
          >
            Delete
          </Button>
        }
      />
      {saved && <Notice>Saved.</Notice>}
      <PostEditor
        initial={{ title: data.title, body: data.body, published: data.published }}
        submitLabel="Save changes"
        onSubmit={async (v) => {
          setSaved(false);
          await adminBlogApi.update(pid, v);
          await reload();
          setSaved(true);
        }}
      />
    </>
  );
}
