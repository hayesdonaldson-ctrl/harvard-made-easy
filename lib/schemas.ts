import * as z from "zod/v4";

/** The three things this app can produce from source material. */
export const OUTPUT_TYPES = ["flashcards", "study_guide", "practice_test"] as const;
export type OutputType = (typeof OUTPUT_TYPES)[number];

export const DIFFICULTIES = ["intro", "standard", "advanced"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/* ------------------------------- Flashcards ------------------------------- */

export const FlashcardSchema = z.object({
  front: z.string().describe("The prompt side: a question, term, or cue."),
  back: z.string().describe("The answer side: concise, self-contained."),
  hint: z.string().describe("An optional one-line nudge. Empty string if none."),
  tag: z.string().describe("A short topic label for grouping, e.g. 'Cell Biology'."),
});

export const FlashcardDeckSchema = z.object({
  title: z.string().describe("A short title for the deck."),
  cards: z.array(FlashcardSchema).min(1),
});
export type FlashcardDeck = z.infer<typeof FlashcardDeckSchema>;

/* ------------------------------ Study guide ------------------------------ */

export const StudyGuideSchema = z.object({
  title: z.string(),
  overview: z.string().describe("A 2-4 sentence orientation to the material."),
  sections: z
    .array(
      z.object({
        heading: z.string(),
        summary: z.string().describe("A tight prose summary of this section, in Markdown."),
        key_points: z.array(z.string()).describe("The must-know bullet points."),
        key_terms: z.array(
          z.object({ term: z.string(), definition: z.string() }),
        ),
      }),
    )
    .min(1),
  connections: z
    .array(z.string())
    .describe("Cross-cutting themes or how sections relate to each other."),
  likely_exam_topics: z
    .array(z.string())
    .describe("Topics most likely to be tested, based on emphasis in the source."),
});
export type StudyGuide = z.infer<typeof StudyGuideSchema>;

/* ----------------------------- Practice test ----------------------------- */

export const QUESTION_KINDS = ["multiple_choice", "short_answer", "essay"] as const;

export const QuestionSchema = z.object({
  id: z.string().describe("A stable id like 'q1'."),
  kind: z.enum(QUESTION_KINDS),
  prompt: z.string(),
  /** Only for multiple_choice. Empty array otherwise. */
  options: z.array(z.string()).describe("4-5 options for multiple_choice; [] otherwise."),
  /** For multiple_choice: the exact text of the correct option. Otherwise a model answer. */
  answer: z.string().describe("Correct option text (MC) or a model/reference answer."),
  explanation: z.string().describe("Why the answer is correct; teaches the concept."),
  points: z.number().describe("Point value, e.g. 1 for MC, 3-5 for short answer, 10 for essay."),
  rubric: z
    .string()
    .describe("For short_answer/essay: what a full-credit response must contain. Empty for MC."),
});
export type Question = z.infer<typeof QuestionSchema>;

export const PracticeTestSchema = z.object({
  title: z.string(),
  instructions: z.string(),
  questions: z.array(QuestionSchema).min(1),
});
export type PracticeTest = z.infer<typeof PracticeTestSchema>;

/* ------------------------------- Grading -------------------------------- */

export const GradedAnswerSchema = z.object({
  id: z.string(),
  awarded_points: z.number(),
  max_points: z.number(),
  verdict: z.enum(["correct", "partial", "incorrect", "unanswered"]),
  feedback: z.string().describe("Specific, constructive feedback addressed to the student."),
});

export const GradeResultSchema = z.object({
  results: z.array(GradedAnswerSchema),
  overall_feedback: z.string(),
});
export type GradeResult = z.infer<typeof GradeResultSchema>;
