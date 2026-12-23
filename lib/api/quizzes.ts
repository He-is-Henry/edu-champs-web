import { http } from "./http";
import type {
  AdminQuiz,
  AnswersVisibility,
  QuizQuestionInput,
  QuizResult,
  QuizResultRow,
  QuizStart,
  QuizSummary,
  StudentQuizItem,
} from "./types";

export interface QuizDraft {
  title: string;
  description?: string;
  questions: QuizQuestionInput[];
}

export interface QuizSettings {
  published?: boolean;
  timeLimitMinutes?: number | null;
  opensAt?: string | null;
  closesAt?: string | null;
  attemptsAllowed?: number;
  showAnswers?: AnswersVisibility;
}

export const adminQuizzesApi = {
  /** Validates pasted JSON on the server (same rules as saving) and returns the clean quiz */
  async parse(json: string) {
    const { data } = await http.post<QuizDraft>("/admin/quizzes/parse", { json });
    return data;
  },
  async list(cohortId: string) {
    const { data } = await http.get<{ items: QuizSummary[] }>(`/admin/cohorts/${cohortId}/quizzes`);
    return data.items;
  },
  async create(cohortId: string, body: QuizDraft & QuizSettings) {
    const { data } = await http.post<AdminQuiz>(`/admin/cohorts/${cohortId}/quizzes`, body);
    return data;
  },
  async get(id: string) {
    const { data } = await http.get<AdminQuiz>(`/admin/quizzes/${id}`);
    return data;
  },
  async update(id: string, body: Partial<QuizDraft> & QuizSettings) {
    const { data } = await http.patch<AdminQuiz>(`/admin/quizzes/${id}`, body);
    return data;
  },
  async remove(id: string) {
    await http.delete(`/admin/quizzes/${id}`);
  },
  async results(id: string) {
    const { data } = await http.get<{
      quiz: { id: string; title: string; total: number };
      summary: { students: number; taken: number; averageScore: number | null };
      items: QuizResultRow[];
    }>(`/admin/quizzes/${id}/results`);
    return data;
  },
};

export const quizzesApi = {
  async list(cohortId: string) {
    const { data } = await http.get<{ items: StudentQuizItem[] }>("/quizzes", { params: { cohort: cohortId } });
    return data.items;
  },
  async start(quizId: string) {
    const { data } = await http.post<QuizStart>(`/quizzes/${quizId}/start`);
    return data;
  },
  async saveAnswers(attemptId: string, answers: Record<string, number>) {
    await http.put(`/quizzes/attempts/${attemptId}/answers`, { answers });
  },
  async submit(attemptId: string, answers: Record<string, number>) {
    const { data } = await http.post<QuizResult>(`/quizzes/attempts/${attemptId}/submit`, { answers });
    return data;
  },
  async result(attemptId: string) {
    const { data } = await http.get<QuizResult>(`/quizzes/attempts/${attemptId}`);
    return data;
  },
};
