"use client";

import { useState } from "react";
import type { PracticeTest } from "@/lib/schemas";
import { downloadFile, practiceTestToMarkdown } from "@/lib/exporters";

type GradedAnswer = {
  id: string;
  awarded_points: number;
  max_points: number;
  verdict: "correct" | "partial" | "incorrect" | "unanswered";
  feedback: string;
};

type GradeResponse = {
  results: GradedAnswer[];
  overall_feedback: string;
  score: { earned: number; possible: number; percent: number };
};

const KIND_LABEL: Record<string, string> = {
  multiple_choice: "Multiple choice",
  short_answer: "Short answer",
  essay: "Essay",
};

const VERDICT_STYLE: Record<GradedAnswer["verdict"], string> = {
  correct: "text-green-700 dark:text-green-400",
  partial: "text-amber-600 dark:text-amber-400",
  incorrect: "text-crimson",
  unanswered: "text-[var(--muted)]",
};

export default function PracticeTestView({ test }: { test: PracticeTest }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GradeResponse | null>(null);

  const graded = new Map(result?.results.map((r) => [r.id, r]) ?? []);

  async function submit() {
    setGrading(true);
    setError(null);
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test, answers }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Grading failed.");
      setResult(json);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed.");
    } finally {
      setGrading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{test.title}</h2>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">{test.instructions}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={() =>
              downloadFile("practice-test.md", practiceTestToMarkdown(test, false), "text/markdown")
            }
            className="card rounded-md px-3 py-1.5 text-sm hover:border-crimson"
          >
            Print version
          </button>
          <button
            onClick={() =>
              downloadFile(
                "practice-test-answer-key.md",
                practiceTestToMarkdown(test, true),
                "text/markdown",
              )
            }
            className="card rounded-md px-3 py-1.5 text-sm hover:border-crimson"
          >
            Answer key
          </button>
        </div>
      </div>

      {result && (
        <div className="card rounded-xl border-crimson p-5">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold">{result.score.percent}%</span>
            <span className="text-[var(--muted)]">
              {result.score.earned} / {result.score.possible} points
            </span>
          </div>
          {result.overall_feedback && <p className="mt-2 text-sm">{result.overall_feedback}</p>}
        </div>
      )}

      <ol className="space-y-5">
        {test.questions.map((q, i) => {
          const g = graded.get(q.id);
          return (
            <li key={q.id} className="card rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  <span className="text-[var(--muted)]">{i + 1}.</span> {q.prompt}
                </p>
                <span className="shrink-0 whitespace-nowrap text-xs text-[var(--muted)]">
                  {KIND_LABEL[q.kind]} · {q.points} pt{q.points === 1 ? "" : "s"}
                </span>
              </div>

              {q.kind === "multiple_choice" ? (
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, j) => {
                    const checked = answers[q.id] === opt;
                    const isCorrect = result && opt === q.answer;
                    return (
                      <label
                        key={j}
                        className={`flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm ${
                          isCorrect
                            ? "border-green-500"
                            : checked
                              ? "border-crimson"
                              : "border-[var(--line)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          className="mt-0.5"
                          checked={checked}
                          disabled={!!result}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                        />
                        <span>
                          {String.fromCharCode(65 + j)}. {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  className="card mt-3 w-full rounded-md p-3 text-sm"
                  rows={q.kind === "essay" ? 8 : 4}
                  placeholder="Your answer…"
                  value={answers[q.id] ?? ""}
                  disabled={!!result}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                />
              )}

              {g && (
                <div className="mt-3 rounded-md bg-[var(--bg)] p-3 text-sm">
                  <p className={`font-semibold ${VERDICT_STYLE[g.verdict]}`}>
                    {g.verdict.toUpperCase()} — {g.awarded_points}/{g.max_points} pts
                  </p>
                  <p className="mt-1">{g.feedback}</p>
                  {q.kind !== "multiple_choice" && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[var(--muted)]">Model answer</summary>
                      <p className="mt-1 whitespace-pre-wrap">{q.answer}</p>
                    </details>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {error && <p className="text-sm text-crimson">{error}</p>}

      {!result ? (
        <button
          onClick={submit}
          disabled={grading}
          className="rounded-md bg-crimson px-5 py-2.5 font-medium text-white disabled:opacity-60"
        >
          {grading ? "Grading…" : "Submit for grading"}
        </button>
      ) : (
        <button
          onClick={() => {
            setResult(null);
            setAnswers({});
          }}
          className="card rounded-md px-5 py-2.5 font-medium"
        >
          Retake
        </button>
      )}
    </div>
  );
}
