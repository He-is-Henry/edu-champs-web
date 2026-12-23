"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { emptyQuiz, QuizEditor, toPayload, type QuizFormValue } from "@/components/admin/QuizEditor";
import { PageHeader } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { adminQuizzesApi } from "@/lib/api/quizzes";

export default function NewQuizPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [value, setValue] = useState<QuizFormValue>(emptyQuiz);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const body = toPayload(value);
      const quiz = await adminQuizzesApi.create(id, {
        title: body.title!,
        description: body.description,
        questions: body.questions!,
        published: body.published,
        attemptsAllowed: body.attemptsAllowed,
        showAnswers: body.showAnswers,
        timeLimitMinutes: body.timeLimitMinutes,
        opensAt: body.opensAt,
        closesAt: body.closesAt,
      });
      router.push(`/admin/quizzes/${quiz.id}`);
    } catch (err) {
      setError(apiError(err));
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New quiz"
        subtitle={
          <Link href={`/admin/cohorts/${id}`} className="text-teal-700 hover:underline">
            Back to cohort
          </Link>
        }
      />
      <QuizEditor value={value} onChange={setValue} onSubmit={save} submitLabel="Create quiz" saving={saving} error={error} />
    </>
  );
}
