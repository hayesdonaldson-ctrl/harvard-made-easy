import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropic, MODEL, assertKey } from "@/lib/anthropic";
import { buildSourceContent } from "@/lib/extract";
import { SYSTEM_PROMPT, buildTaskPrompt } from "@/lib/prompts";
import {
  DIFFICULTIES,
  FlashcardDeckSchema,
  OUTPUT_TYPES,
  PracticeTestSchema,
  StudyGuideSchema,
  type Difficulty,
  type OutputType,
} from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 300;

const SCHEMAS = {
  flashcards: FlashcardDeckSchema,
  study_guide: StudyGuideSchema,
  practice_test: PracticeTestSchema,
} as const;

const MAX_TOKENS: Record<OutputType, number> = {
  flashcards: 16000,
  study_guide: 32000,
  practice_test: 32000,
};

function clampCount(raw: string | null, outputType: OutputType): number {
  const n = Number.parseInt(raw ?? "", 10);
  const fallback = outputType === "flashcards" ? 25 : outputType === "practice_test" ? 12 : 0;
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.max(n, 3), outputType === "flashcards" ? 80 : 40);
}

export async function POST(req: NextRequest) {
  try {
    assertKey();

    const form = await req.formData();
    const outputType = String(form.get("outputType") || "") as OutputType;
    const difficulty = String(form.get("difficulty") || "standard") as Difficulty;
    const focus = String(form.get("focus") || "");
    const text = String(form.get("text") || "");
    const files = form.getAll("files").filter((f): f is File => f instanceof File);

    if (!OUTPUT_TYPES.includes(outputType)) {
      return NextResponse.json({ error: "Invalid output type." }, { status: 400 });
    }
    if (!DIFFICULTIES.includes(difficulty)) {
      return NextResponse.json({ error: "Invalid difficulty." }, { status: 400 });
    }

    const count = clampCount(form.get("count") as string | null, outputType);
    const { blocks, notes } = await buildSourceContent(text, files);

    if (blocks.length === 0) {
      return NextResponse.json(
        { error: "No usable source material. Paste some text or attach a file." },
        { status: 400 },
      );
    }

    const userContent: Anthropic.ContentBlockParam[] = [
      {
        type: "text",
        text: "Here is the course material to work from. Everything after this line and before the task instructions is source material.",
      },
      ...blocks,
      { type: "text", text: buildTaskPrompt({ outputType, difficulty, count, focus }) },
    ];

    const schema = SCHEMAS[outputType];

    const message = await getAnthropic().messages.parse({
      model: MODEL,
      max_tokens: MAX_TOKENS[outputType],
      system: SYSTEM_PROMPT,
      output_config: {
        effort: "high",
        format: zodOutputFormat(schema),
      },
      messages: [{ role: "user", content: userContent }],
    });

    if (message.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "The model declined this request. Try different source material." },
        { status: 422 },
      );
    }

    if (!message.parsed_output) {
      return NextResponse.json(
        {
          error:
            message.stop_reason === "max_tokens"
              ? "The response was cut off (too long). Try a smaller count or less material."
              : "Could not parse the model's response. Please try again.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      outputType,
      difficulty,
      notes,
      data: message.parsed_output,
      usage: {
        input_tokens: message.usage.input_tokens,
        output_tokens: message.usage.output_tokens,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: statusFor(err) });
  }
}

function statusFor(err: unknown): number {
  if (err instanceof Anthropic.AuthenticationError) return 401;
  if (err instanceof Anthropic.RateLimitError) return 429;
  if (err instanceof Anthropic.APIError && typeof err.status === "number") return err.status;
  return 500;
}

function errorMessage(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return "Anthropic rejected the API key. Check ANTHROPIC_API_KEY in .env.local.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Rate limited by the Anthropic API. Wait a moment and try again.";
  }
  if (err instanceof Anthropic.APIError) {
    return `Anthropic API error (${err.status}): ${err.message}`;
  }
  if (err instanceof Error) return err.message;
  return "Unexpected server error.";
}
