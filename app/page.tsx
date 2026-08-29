"use client";

import { useRef, useState } from "react";
import Flashcards from "@/components/Flashcards";
import StudyGuideView from "@/components/StudyGuideView";
import PracticeTestView from "@/components/PracticeTestView";
import type {
  Difficulty,
  FlashcardDeck,
  OutputType,
  PracticeTest,
  StudyGuide,
} from "@/lib/schemas";

type Result =
  | { outputType: "flashcards"; notes: string[]; data: FlashcardDeck }
  | { outputType: "study_guide"; notes: string[]; data: StudyGuide }
  | { outputType: "practice_test"; notes: string[]; data: PracticeTest };

const OUTPUTS: { id: OutputType; label: string; blurb: string }[] = [
  { id: "flashcards", label: "Flashcards", blurb: "Spaced-repetition Q&A cards you can flip and export to Anki." },
  { id: "study_guide", label: "Study guide", blurb: "A structured, comprehensive review of everything in the material." },
  { id: "practice_test", label: "Practice test", blurb: "A graded exam with multiple choice, short answer, and essays." },
];

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: "intro", label: "Intro" },
  { id: "standard", label: "Standard" },
  { id: "advanced", label: "Advanced" },
];

export default function Home() {
  const [outputType, setOutputType] = useState<OutputType>("flashcards");
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [count, setCount] = useState(20);
  const [focus, setFocus] = useState("");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const showCount = outputType !== "study_guide";
  const hasSource = text.trim().length > 0 || files.length > 0;

  async function generate() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.set("outputType", outputType);
      fd.set("difficulty", difficulty);
      fd.set("count", String(count));
      fd.set("focus", focus);
      fd.set("text", text);
      for (const f of files) fd.append("files", f);

      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Generation failed.");
      setResult({ outputType: json.outputType, notes: json.notes, data: json.data });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Harvard <span className="text-crimson">Made Easy</span>
        </h1>
        <p className="mt-1 text-[var(--muted)]">
          Drop in lecture notes, textbook pages, or a whole syllabus. Get flashcards, a study guide,
          or a graded practice test.
        </p>
      </header>

      {!result && (
        <div className="space-y-6">
          <section>
            <label className="mb-2 block text-sm font-semibold">1. What do you want?</label>
            <div className="grid gap-2 sm:grid-cols-3">
              {OUTPUTS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setOutputType(o.id)}
                  className={`card rounded-xl p-3 text-left text-sm transition ${
                    outputType === o.id ? "border-crimson ring-1 ring-crimson" : "hover:border-crimson"
                  }`}
                >
                  <span className="font-semibold">{o.label}</span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">{o.blurb}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <label className="mb-2 block text-sm font-semibold">2. Add your material</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder="Paste lecture notes, a reading, or a syllabus here…"
              className="card w-full rounded-xl p-3 text-sm"
            />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => fileInput.current?.click()}
                className="card rounded-md px-3 py-1.5 text-sm hover:border-crimson"
              >
                Attach files
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.csv,image/*"
                className="hidden"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              />
              <span className="text-xs text-[var(--muted)]">
                PDF, Word (.docx), text, or photos of notes
              </span>
            </div>
            {files.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-[var(--muted)]">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span>• {f.name}</span>
                    <button
                      onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      className="text-crimson"
                    >
                      remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">3. Difficulty</label>
              <div className="flex gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`card rounded-md px-3 py-1.5 text-sm ${
                      difficulty === d.id ? "border-crimson ring-1 ring-crimson" : ""
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            {showCount && (
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  {outputType === "flashcards" ? "Number of cards" : "Number of questions"}: {count}
                </label>
                <input
                  type="range"
                  min={outputType === "flashcards" ? 5 : 3}
                  max={outputType === "flashcards" ? 60 : 25}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full accent-crimson"
                />
              </div>
            )}
          </section>

          <section>
            <label className="mb-2 block text-sm font-semibold">
              4. Anything to focus on? <span className="font-normal text-[var(--muted)]">(optional)</span>
            </label>
            <input
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="e.g. the parts about mitosis, or chapters 3–4"
              className="card w-full rounded-md p-2.5 text-sm"
            />
          </section>

          {error && <p className="text-sm text-crimson">{error}</p>}

          <button
            onClick={generate}
            disabled={loading || !hasSource}
            className="w-full rounded-xl bg-crimson px-5 py-3 font-medium text-white transition disabled:opacity-50"
          >
            {loading
              ? "Working… this can take up to a minute"
              : `Generate ${OUTPUTS.find((o) => o.id === outputType)!.label.toLowerCase()}`}
          </button>
          {!hasSource && (
            <p className="-mt-3 text-center text-xs text-[var(--muted)]">
              Add some material to get started.
            </p>
          )}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <button
            onClick={() => setResult(null)}
            className="text-sm text-crimson underline"
          >
            ← Start over
          </button>

          {result.notes.length > 0 && (
            <p className="text-xs text-[var(--muted)]">
              Built from: {result.notes.join(" · ")}
            </p>
          )}

          {result.outputType === "flashcards" && <Flashcards deck={result.data} />}
          {result.outputType === "study_guide" && <StudyGuideView guide={result.data} />}
          {result.outputType === "practice_test" && <PracticeTestView test={result.data} />}
        </div>
      )}

      <footer className="mt-16 border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">
        Generated with Claude. Always check important facts against your source material.
      </footer>
    </main>
  );
}
