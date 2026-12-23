"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, ErrorBanner, PageHeader, PageLoader } from "@/components/ui";
import { apiError } from "@/lib/api/http";
import { quizzesApi } from "@/lib/api/quizzes";
import type { QuizStart } from "@/lib/api/types";

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function TakeQuizPage() {
  const { qid } = useParams<{ qid: string }>();
  const router = useRouter();
  const [quiz, setQuiz] = useState<QuizStart | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittedRef = useRef(false);
  const startedRef = useRef(false);

  useEffect(() => {
    // Strict mode runs effects twice in dev; starting twice would be harmless (it resumes) but wasteful
    if (startedRef.current) return;
    startedRef.current = true;
    quizzesApi
      .start(qid)
      .then((q) => {
        setQuiz(q);
        setAnswers(q.answers);
      })
      .catch((err) => setError(apiError(err)));
  }, [qid]);

  const submit = useCallback(async () => {
    if (!quiz || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await quizzesApi.submit(quiz.attemptId, answersRef.current);
      router.replace(`/quizzes/result/${res.attemptId}`);
    } catch (err) {
      submittedRef.current = false;
      setError(apiError(err));
      setSubmitting(false);
    }
  }, [quiz, router]);

  // Countdown; auto-submit at zero
  useEffect(() => {
    if (!quiz?.deadline) return;
    const end = new Date(quiz.deadline).getTime();
    const tick = () => {
      const remaining = end - Date.now();
      setLeft(remaining);
      if (remaining <= 0) void submit();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [quiz, submit]);

  // Autosave a moment after the last change, so a refresh keeps progress
  useEffect(() => {
    if (!quiz || submittedRef.current) return;
    const t = setTimeout(() => {
      quizzesApi.saveAnswers(quiz.attemptId, answers).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [answers, quiz]);

  if (error && !quiz) {
    return (
      <>
        <PageHeader title="Quiz" />
        <ErrorBanner message={error} />
        <Link href="/dashboard" className="mt-4 inline-block text-sm text-teal-700 hover:underline">
          Back to dashboard
        </Link>
      </>
    );
  }
  if (!quiz) return <PageLoader />;

  const answered = quiz.questions.filter((q) => answers[q.id] !== undefined).length;
  const low = left !== null && left < 60_000;

  return (
    <>
      <PageHeader
        title={quiz.title}
        subtitle={quiz.description}
        action={
          left !== null && (
            <span className={`rounded-lg px-3 py-1.5 font-mono text-sm font-semibold ${low ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-800"}`}>
              {clock(left)}
            </span>
          )
        }
      />
      <div className="space-y-4">
        {quiz.questions.map((q, i) => (
          <Card key={q.id}>
            <p className="mb-3 text-sm font-medium text-slate-900">
              {i + 1}. {q.question}
            </p>
            <div className="space-y-2">
              {q.options.map((o, k) => (
                <label
                  key={k}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
                    answers[q.id] === k ? "border-teal-600 bg-teal-50" : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    className="mt-0.5"
                    name={q.id}
                    checked={answers[q.id] === k}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: k }))}
                  />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </Card>
        ))}
        <ErrorBanner message={error} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-500">
            {answered} of {quiz.questions.length} answered
          </span>
          <Button
            loading={submitting}
            onClick={() => {
              const missing = quiz.questions.length - answered;
              if (missing > 0 && !window.confirm(`${missing} question${missing > 1 ? "s are" : " is"} unanswered. Submit anyway?`)) return;
              void submit();
            }}
          >
            Submit
          </Button>
        </div>
      </div>
    </>
  );
}
