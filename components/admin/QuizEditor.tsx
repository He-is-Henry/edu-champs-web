"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Badge, Button, Card, ErrorBanner, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { adminQuizzesApi, type QuizDraft, type QuizSettings } from "@/lib/api/quizzes";
import { apiError } from "@/lib/api/http";
import type { AnswersVisibility, QuizQuestionInput } from "@/lib/api/types";
import { isoToLocalInput, localInputToIso } from "@/lib/format";
import { downloadText, QUIZ_AI_PROMPT, QUIZ_TEMPLATE_JSON } from "@/lib/quizPrompt";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export interface QuizFormValue extends QuizDraft, Required<Pick<QuizSettings, "attemptsAllowed" | "showAnswers">> {
  published: boolean;
  timeLimitMinutes: string; // empty = no limit
  opensAt: string; // datetime-local value
  closesAt: string;
}

export const emptyQuiz = (): QuizFormValue => ({
  title: "",
  description: "",
  questions: [{ question: "", options: ["", ""], answer: "A" }],
  published: false,
  timeLimitMinutes: "",
  opensAt: "",
  closesAt: "",
  attemptsAllowed: 1,
  showAnswers: "after_submit",
});

/** Body for create/update: empty settings become null so the server clears them */
export function toPayload(v: QuizFormValue, includeQuestions = true) {
  const body: QuizSettings & Partial<QuizDraft> = {
    title: v.title.trim(),
    description: v.description?.trim() || undefined,
    published: v.published,
    attemptsAllowed: v.attemptsAllowed,
    showAnswers: v.showAnswers,
    timeLimitMinutes: v.timeLimitMinutes ? Number(v.timeLimitMinutes) : null,
    opensAt: v.opensAt ? localInputToIso(v.opensAt) : null,
    closesAt: v.closesAt ? localInputToIso(v.closesAt) : null,
  };
  if (includeQuestions) {
    body.questions = v.questions.map((q) => ({
      question: q.question.trim(),
      options: q.options.map((o) => o.trim()),
      answer: q.answer,
      explanation: q.explanation?.trim() || undefined,
    }));
  }
  return body;
}

export function fromQuiz(q: {
  title: string;
  description?: string;
  published: boolean;
  timeLimitMinutes?: number;
  opensAt?: string;
  closesAt?: string;
  attemptsAllowed: number;
  showAnswers: AnswersVisibility;
  questions: QuizQuestionInput[];
}): QuizFormValue {
  return {
    title: q.title,
    description: q.description ?? "",
    questions: q.questions.map((x) => ({ question: x.question, options: [...x.options], answer: x.answer, explanation: x.explanation ?? "" })),
    published: q.published,
    timeLimitMinutes: q.timeLimitMinutes ? String(q.timeLimitMinutes) : "",
    opensAt: isoToLocalInput(q.opensAt),
    closesAt: isoToLocalInput(q.closesAt),
    attemptsAllowed: q.attemptsAllowed,
    showAnswers: q.showAnswers,
  };
}

function PasteJson({ onLoad }: { onLoad: (d: QuizDraft) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    setError(null);
    try {
      onLoad(await adminQuizzesApi.parse(text));
      setText("");
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
      <div>
        <p className="text-sm font-medium text-slate-800">Import from JSON</p>
        <p className="text-xs text-slate-500">
          Got a big pile of questions? Copy the AI prompt, paste it into any AI chat followed by your questions, then paste the reply
          here. It is checked on the server and loaded into the form below so you can review it before saving.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={QUIZ_AI_PROMPT} label="Copy AI prompt" />
        <CopyButton text={QUIZ_TEMPLATE_JSON} label="Copy JSON template" />
        <Button type="button" variant="secondary" size="sm" onClick={() => downloadText("quiz-template.json", QUIZ_TEMPLATE_JSON)}>
          Download template
        </Button>
      </div>
      <Textarea
        rows={7}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='{ "title": "...", "questions": [ { "question": "...", "options": ["...", "..."], "answer": "B" } ] }'
        className="font-mono text-xs"
      />
      <ErrorBanner message={error} />
      <Button type="button" size="sm" onClick={check} loading={busy} disabled={!text.trim()}>
        Check and load
      </Button>
    </div>
  );
}

function QuestionEditor({
  index,
  q,
  locked,
  onChange,
  onRemove,
}: {
  index: number;
  q: QuizQuestionInput;
  locked: boolean;
  onChange: (q: QuizQuestionInput) => void;
  onRemove: () => void;
}) {
  const setOption = (i: number, v: string) => onChange({ ...q, options: q.options.map((o, k) => (k === i ? v : o)) });
  const removeOption = (i: number) => {
    const options = q.options.filter((_, k) => k !== i);
    const ans = LETTERS.indexOf(q.answer);
    // keep the right answer pointing at the same option, or fall back to A if it was the one removed
    const answer = ans === i ? "A" : ans > i ? LETTERS[ans - 1] : q.answer;
    onChange({ ...q, options, answer });
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-slate-700">Question {index + 1}</span>
        {!locked && (
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
      <Textarea rows={2} disabled={locked} value={q.question} onChange={(e) => onChange({ ...q, question: e.target.value })} placeholder="Question" />
      <div className="space-y-2">
        {q.options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-500" title="Mark as the correct answer">
              <input
                type="radio"
                name={`ans-${index}`}
                disabled={locked}
                checked={q.answer === LETTERS[i]}
                onChange={() => onChange({ ...q, answer: LETTERS[i] })}
              />
              {LETTERS[i]}
            </label>
            <Input disabled={locked} value={o} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${LETTERS[i]}`} />
            {!locked && q.options.length > 2 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => removeOption(i)} aria-label={`Remove option ${LETTERS[i]}`}>
                ×
              </Button>
            )}
          </div>
        ))}
        {!locked && q.options.length < 6 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => onChange({ ...q, options: [...q.options, ""] })}>
            Add option
          </Button>
        )}
      </div>
      <Input
        disabled={locked}
        value={q.explanation ?? ""}
        onChange={(e) => onChange({ ...q, explanation: e.target.value })}
        placeholder="Explanation shown with the answer (optional)"
      />
    </div>
  );
}

export function QuizEditor({
  value,
  onChange,
  onSubmit,
  submitLabel,
  saving,
  error,
  locked = false,
}: {
  value: QuizFormValue;
  onChange: (v: QuizFormValue) => void;
  onSubmit: () => void;
  submitLabel: string;
  saving: boolean;
  error: string | null;
  /** true once students have attempted it: questions can no longer change */
  locked?: boolean;
}) {
  const [loaded, setLoaded] = useState<number | null>(null);
  const set = <K extends keyof QuizFormValue>(k: K, v: QuizFormValue[K]) => onChange({ ...value, [k]: v });

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Card title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Title">
              <Input required value={value.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description (optional)">
              <Textarea rows={2} value={value.description ?? ""} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
          <Field label="Time limit (minutes)" hint="Leave empty for no limit">
            <Input type="number" min={1} max={600} value={value.timeLimitMinutes} onChange={(e) => set("timeLimitMinutes", e.target.value)} />
          </Field>
          <Field label="Attempts allowed">
            <Input type="number" min={1} max={20} value={value.attemptsAllowed} onChange={(e) => set("attemptsAllowed", Math.max(1, Number(e.target.value) || 1))} />
          </Field>
          <Field label="Opens (optional)" hint="Your own timezone">
            <Input type="datetime-local" value={value.opensAt} onChange={(e) => set("opensAt", e.target.value)} />
          </Field>
          <Field label="Closes (optional)">
            <Input type="datetime-local" value={value.closesAt} onChange={(e) => set("closesAt", e.target.value)} />
          </Field>
          <Field label="Show correct answers">
            <Select value={value.showAnswers} onChange={(e) => set("showAnswers", e.target.value as AnswersVisibility)}>
              <option value="after_submit">Right after submitting</option>
              <option value="after_close">After the quiz closes</option>
              <option value="never">Never</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
            <input type="checkbox" checked={value.published} onChange={(e) => set("published", e.target.checked)} />
            Published (visible to students)
          </label>
        </div>
      </Card>

      <Card
        title={`Questions (${value.questions.length})`}
        action={locked ? <Badge tone="amber">Locked: students have attempted it</Badge> : undefined}
      >
        <div className="space-y-4">
          {!locked && (
            <PasteJson
              onLoad={(d) => {
                onChange({ ...value, title: value.title || d.title, description: value.description || d.description || "", questions: d.questions });
                setLoaded(d.questions.length);
              }}
            />
          )}
          {loaded !== null && <Notice>Loaded {loaded} questions. Review them below, then save.</Notice>}
          {value.questions.map((q, i) => (
            <QuestionEditor
              key={i}
              index={i}
              q={q}
              locked={locked}
              onChange={(nq) => set("questions", value.questions.map((x, k) => (k === i ? nq : x)))}
              onRemove={() => set("questions", value.questions.filter((_, k) => k !== i))}
            />
          ))}
          {!locked && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => set("questions", [...value.questions, { question: "", options: ["", ""], answer: "A" }])}
            >
              Add question
            </Button>
          )}
        </div>
      </Card>

      <ErrorBanner message={error} />
      <Button type="submit" loading={saving}>
        {submitLabel}
      </Button>
    </form>
  );
}
