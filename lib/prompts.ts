import type { Difficulty, OutputType } from "./schemas";

const DIFFICULTY_NOTE: Record<Difficulty, string> = {
  intro:
    "Audience: someone seeing this material for the first time. Prioritize clarity, define jargon, keep cognitive load low.",
  standard:
    "Audience: a student actively taking the course. Assume basic familiarity; aim at typical midterm/final rigor.",
  advanced:
    "Audience: a strong student preparing for a demanding exam. Push toward synthesis, edge cases, and application.",
};

export const SYSTEM_PROMPT = `You are an expert study-materials designer who turns raw course material — lecture notes, textbook pages, whole syllabi — into high-quality learning tools.

Principles:
- Ground everything strictly in the supplied material. Do not invent facts, dates, or citations that aren't supported by the source. If the source is thin on a topic, cover what's there rather than padding.
- If the input is a syllabus or outline (topics, schedule, readings, policies), treat the listed topics and learning objectives as the scope: build materials that cover that whole arc at a survey level, and note where a topic would need the underlying readings to go deeper.
- Prefer precise, testable statements over vague ones. Model good academic writing.
- Keep each item self-contained: a student should understand it without re-reading the source.
- Never include course logistics (office hours, grading policy, late penalties) as study content.`;

export function buildTaskPrompt(opts: {
  outputType: OutputType;
  difficulty: Difficulty;
  count: number;
  focus: string;
}): string {
  const { outputType, difficulty, count, focus } = opts;
  const focusLine = focus.trim()
    ? `\n\nThe student specifically wants to focus on: ${focus.trim()}. Weight the material accordingly, but don't ignore other essential points.`
    : "";

  const common = `${DIFFICULTY_NOTE[difficulty]}${focusLine}`;

  switch (outputType) {
    case "flashcards":
      return `Create a flashcard deck from the material above.

${common}

- Produce about ${count} cards (fewer is fine if the material is short; never pad).
- Mix recall (definitions, facts) with understanding (why, how, compare/contrast).
- Fronts should be a single clear question or cue. Backs should be complete but tight — one to three sentences, or a short list.
- Use the "hint" field only when a card is genuinely hard; otherwise pass an empty string.
- Group related cards with a consistent short "tag".`;

    case "study_guide":
      return `Create a comprehensive study guide from the material above.

${common}

- Break the material into logical sections that follow its structure.
- For each section: a prose summary (Markdown allowed), the key points a student must know, and the key terms with definitions.
- Fill "connections" with cross-cutting themes and relationships between sections.
- Fill "likely_exam_topics" based on what the source emphasizes (repetition, framing, stated objectives).
- Be thorough: this should be able to replace re-reading the source.`;

    case "practice_test":
      return `Create a graded practice test from the material above.

${common}

- Produce about ${count} questions total, ordered roughly easy → hard.
- Use a mix: mostly multiple_choice, several short_answer, and 1 essay if the material supports it.
- multiple_choice: 4 plausible options, exactly one correct; put the correct option's exact text in "answer"; distractors should reflect real misconceptions. Leave "rubric" empty.
- short_answer / essay: put a strong model answer in "answer" and a concrete full-credit checklist in "rubric".
- Every question needs an "explanation" that teaches the underlying concept.
- Assign sensible "points" (multiple_choice ~1, short_answer ~3-5, essay ~10).`;
  }
}

export const GRADING_SYSTEM_PROMPT = `You are a fair, encouraging exam grader. You grade a student's answers against the provided model answers and rubrics.

Rules:
- Award partial credit generously where the student shows real understanding, but hold the line on factual errors.
- For multiple_choice: full points only for the exact correct option, otherwise zero.
- For short_answer/essay: judge against the rubric. Award proportional points and explain what was missing.
- If an answer is blank or "I don't know", mark it "unanswered" with 0 points and briefly point to what a good answer would cover.
- Feedback is addressed directly to the student ("you"), specific, and actionable. No fluff.`;
