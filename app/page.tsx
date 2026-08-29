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
    <>
      <header className="masthead">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-7">
          <Shield />
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-white/70">
              Ve · Ri · Tas
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight text-white">
              Harvard Made Easy
            </h1>
            <p className="mt-0.5 text-sm text-white/80">
              Lecture notes in. Flashcards, study guides &amp; graded exams out.
            </p>
          </div>
        </div>
        <div className="rule" />
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="mb-8 border-l-2 border-crimson pl-3 font-serif text-lg italic text-[var(--muted)]">
          Drop in lecture notes, textbook pages, or a whole syllabus — get back something you can
          actually study from.
        </p>

      {!result && (
        <div className="space-y-6">
          <section>
            <label className="mb-2 block font-serif text-base font-bold">1. What do you want?</label>
            <div className="grid gap-2 sm:grid-cols-3">
              {OUTPUTS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setOutputType(o.id)}
                  className={`card card-topline rounded-lg p-3 text-left text-sm transition ${
                    outputType === o.id
                      ? "ring-2 ring-crimson"
                      : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <span className="font-serif text-base font-bold">{o.label}</span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">{o.blurb}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <label className="mb-2 block font-serif text-base font-bold">2. Add your material</label>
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
              <label className="mb-2 block font-serif text-base font-bold">3. Difficulty</label>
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
                <label className="mb-2 block font-serif text-base font-bold">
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
            <label className="mb-2 block font-serif text-base font-bold">
              4. Anything to focus on?{" "}
              <span className="font-sans text-sm font-normal text-[var(--muted)]">(optional)</span>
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
            className="w-full rounded-lg bg-crimson px-5 py-3 font-serif text-lg font-bold text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-50"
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
          <p>Generated with Claude. Always check important facts against your source material.</p>
          <p className="mt-1">
            A personal study tool. Not affiliated with, endorsed by, or connected to Harvard
            University.
          </p>
        </footer>
      </main>
    </>
  );
}

function Shield() {
  return (
    <svg
      viewBox="0 0 64 76"
      className="h-14 w-12 shrink-0"
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M32 2 60 12v26c0 20-12 30-28 36C16 68 4 58 4 38V12L32 2Z"
        fill="#fdf6ee"
        stroke="#fdf6ee"
        strokeWidth="2"
      />
      <path
        d="M32 8 54 16v22c0 16-9 24-22 29C19 62 10 54 10 38V16L32 8Z"
        fill="#a51c30"
      />
      <path
        d="M20 30h9v18h-9zM35 30h9v18h-9z"
        fill="#fdf6ee"
      />
      <path d="M20 27l12-4 12 4-12 3-12-3Z" fill="#fdf6ee" />
    </svg>
  );
}
