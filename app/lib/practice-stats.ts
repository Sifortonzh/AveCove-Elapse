import type { QuizQuestion } from "./question-parser";

export function isXQuestion(question: QuizQuestion): boolean {
  const type = String(question.questionType ?? "").normalize("NFKC").trim().toUpperCase();
  const medical = String(question.medicalQuestionType ?? "").normalize("NFKC").trim().toUpperCase();
  return question.multiple === true || /^(?:X(?:型(?:题)?)?|多(?:选(?:题)?)?|不定项(?:选择)?(?:题)?|MULTIPLE(?:[-_ ]CHOICE)?)$/.test(type)
    || question.medicalQuestionType === "X" || /^(?:X型(?:题)?|X)$/.test(medical)
    || question.answer.length > 1;
}

export function questionStemTypeMarker(question: QuizQuestion): "" | "【X】" {
  return isXQuestion(question) && !question.stem.trimEnd().endsWith("【X】") ? "【X】" : "";
}

export function toggleAllQuestionOptions(question: QuizQuestion, selected: readonly string[]): string[] {
  if (!isXQuestion(question)) return [...selected];
  const labels = question.options.map(option => option.label);
  return labels.every(label => selected.includes(label)) ? [] : labels;
}

export type QuestionTypeScope = "single" | "cases" | "all";

export function isCaseQuestion(question: QuizQuestion): boolean {
  if (isXQuestion(question)) return false;
  const type = question.medicalQuestionType ?? (question.questionType === "B" ? "B1" : question.questionType === "C" ? "C" : "A1");
  return type === "A2" || type === "A3" || type === "A4" || type === "B1" || type === "C";
}

export function filterPracticeQuestionTypes(questions: QuizQuestion[], scope: QuestionTypeScope | boolean) {
  if (scope === "cases") return questions.filter(isCaseQuestion);
  if (scope === "single" || scope === true) return questions.filter(question => !isXQuestion(question));
  return questions;
}

export function practiceStats(questions: QuizQuestion[], progress: Record<string, "correct" | "wrong">, scope: QuestionTypeScope | boolean = "all", killed: readonly string[] = []) {
  const excluded = new Set(killed);
  const available = filterPracticeQuestionTypes(questions, scope);
  const answered = available.filter((q) => excluded.has(q.id) || Boolean(progress[q.id])).length;
  const graded = available.filter((q) => !excluded.has(q.id) && Boolean(progress[q.id]));
  const correct = graded.filter((q) => progress[q.id] === "correct").length;
  return { available, total: available.length, answered, graded: graded.length, correct, wrong: graded.length - correct,
    percent: available.length ? answered / available.length * 100 : 0 };
}

export function newerPreferences<T extends { updatedAt?: number }>(local: T, remote: T): T {
  return (remote.updatedAt ?? 0) > (local.updatedAt ?? 0) ? remote : local;
}
