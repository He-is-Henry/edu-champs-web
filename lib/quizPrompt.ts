/** The JSON shape the importer accepts. The answer is the letter of the correct option (A, B, C...). */
export const QUIZ_TEMPLATE = {
  title: "Week 1 quiz: HTML basics",
  description: "Optional short description shown to students",
  questions: [
    {
      question: "Which tag creates a hyperlink?",
      options: ["<link>", "<a>", "<href>", "<url>"],
      answer: "B",
      explanation: "The <a> (anchor) element creates links.",
    },
    {
      question: "HTML stands for HyperText Markup Language.",
      options: ["True", "False"],
      answer: "A",
    },
  ],
};

export const QUIZ_TEMPLATE_JSON = JSON.stringify(QUIZ_TEMPLATE, null, 2);

/**
 * Paste this into any AI chat, then paste your messy questions after it.
 * The reply can be pasted straight into the "Paste JSON" box.
 */
export const QUIZ_AI_PROMPT = `You are converting quiz questions into strict JSON for the Edu-Champs quiz importer.

Convert the questions I paste after this message. Follow these rules exactly:

1. Reply with ONLY one JSON object. No explanation, no markdown, no code fence.
2. Use this shape:
{
  "title": "Short quiz title",
  "description": "Optional one-line description (leave out if none)",
  "questions": [
    {
      "question": "The question text",
      "options": ["Option A text", "Option B text", "Option C text"],
      "answer": "B",
      "explanation": "Optional short reason the answer is correct (leave out if none)"
    }
  ]
}
3. Every question is single-answer multiple choice with 2 to 6 options.
4. "answer" is ONE capital letter: the position of the correct option in "options" (A = first, B = second, and so on).
5. Do not put letters or numbers like "A)" or "1." inside the option text or the question text. Remove them.
6. If a question has no clear correct answer in my text, work it out if you are certain; otherwise leave that question out and list nothing else.
7. Keep the wording of each question and option as written, only fixing obvious typos.
8. True/False questions become two options: ["True", "False"].

My questions:
`;

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
