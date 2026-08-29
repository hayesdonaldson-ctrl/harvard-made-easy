import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropic, MODEL, assertKey } from "@/lib/anthropic";
import { GRADING_SYSTEM_PROMPT } from "@/lib/prompts";
import { GradeResultSchema, PracticeTestSchema, type Question } from "@/lib/schemas";
import * as z from "zod/v4";

export const runtime = "nodejs";
export const maxDuration = 300;

const RequestSchema = z.object({
  test: PracticeTestSchema,
  answers: z.record(z.string(), z.string()),
});

/** Auto-grade multiple choice locally; only free-response goes to the model. */
function autoGradeMC(q: Question, given: string) {
  const correct = given.trim().length > 0 && given.trim() === q.answer.trim();
  return {
    id: q.id,
    awarded_points: correct ? q.points : 0,
    max_points: q.points,
    verdict: given.trim() ? (correct ? "correct" : "incorrect") : "unanswered",
    feedback: correct
      ? "Correct."
      : given.trim()
        ? `Not quite. The correct answer is: ${q.answer}. ${q.explanation}`
        : `You left this blank. The correct answer is: ${q.answer}. ${q.explanation}`,
  } as const;
}

export async function POST(req: NextRequest) {
  try {
    assertKey();

    const body = RequestSchema.parse(await req.json());
    const { test, answers } = body;

    const mcResults = test.questions
      .filter((q) => q.kind === "multiple_choice")
      .map((q) => autoGradeMC(q, answers[q.id] ?? ""));

    const freeResponse = test.questions.filter((q) => q.kind !== "multiple_choice");

    let modelResults: z.infer<typeof GradeResultSchema>["results"] = [];
    let overall = "";

    if (freeResponse.length > 0) {
      const payload = freeResponse.map((q) => ({
        id: q.id,
        kind: q.kind,
        prompt: q.prompt,
        max_points: q.points,
        model_answer: q.answer,
        rubric: q.rubric,
        student_answer: answers[q.id] ?? "",
      }));

      const message = await getAnthropic().messages.parse({
        model: MODEL,
        max_tokens: 8000,
        system: GRADING_SYSTEM_PROMPT,
        output_config: { effort: "medium", format: zodOutputFormat(GradeResultSchema) },
        messages: [
          {
            role: "user",
            content:
              "Grade each of the following free-response answers. Return one result per question id.\n\n" +
              JSON.stringify(payload, null, 2),
          },
        ],
      });

      if (message.parsed_output) {
        modelResults = message.parsed_output.results;
        overall = message.parsed_output.overall_feedback;
      }
    }

    const byId = new Map<string, (typeof mcResults)[number] | (typeof modelResults)[number]>();
    for (const r of mcResults) byId.set(r.id, r);
    for (const r of modelResults) byId.set(r.id, r);

    // Preserve original question order, fill any gaps defensively.
    const results = test.questions.map((q) => {
      const r = byId.get(q.id);
      if (r) return { ...r, max_points: q.points };
      return {
        id: q.id,
        awarded_points: 0,
        max_points: q.points,
        verdict: "unanswered" as const,
        feedback: "This question was not graded.",
      };
    });

    const earned = results.reduce((s, r) => s + r.awarded_points, 0);
    const possible = results.reduce((s, r) => s + r.max_points, 0);

    return NextResponse.json({
      results,
      overall_feedback: overall,
      score: {
        earned: Math.round(earned * 100) / 100,
        possible,
        percent: possible > 0 ? Math.round((earned / possible) * 1000) / 10 : 0,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Malformed grading request." }, { status: 400 });
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Anthropic API error (${err.status}): ${err.message}` },
        { status: typeof err.status === "number" ? err.status : 500 },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected server error." },
      { status: 500 },
    );
  }
}
