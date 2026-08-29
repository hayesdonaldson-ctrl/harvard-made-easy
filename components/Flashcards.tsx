"use client";

import { useMemo, useState } from "react";
import type { FlashcardDeck } from "@/lib/schemas";
import {
  downloadFile,
  flashcardsToCSV,
  flashcardsToTSV,
} from "@/lib/exporters";

export default function Flashcards({ deck }: { deck: FlashcardDeck }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const [tag, setTag] = useState<string>("all");

  const tags = useMemo(
    () => ["all", ...Array.from(new Set(deck.cards.map((c) => c.tag).filter(Boolean)))],
    [deck],
  );
  const cards = useMemo(
    () => deck.cards.map((c, idx) => ({ ...c, idx })).filter((c) => tag === "all" || c.tag === tag),
    [deck, tag],
  );

  const safeI = Math.min(i, cards.length - 1);
  const card = cards[safeI];

  function go(delta: number) {
    setFlipped(false);
    setShowHint(false);
    setI((prev) => {
      const next = prev + delta;
      if (next < 0) return cards.length - 1;
      if (next >= cards.length) return 0;
      return next;
    });
  }

  function mark(isKnown: boolean) {
    setKnown((prev) => {
      const n = new Set(prev);
      if (isKnown) n.add(card.idx);
      else n.delete(card.idx);
      return n;
    });
    go(1);
  }

  if (!card) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{deck.title}</h2>
          <p className="text-sm text-[var(--muted)]">
            {deck.cards.length} cards · {known.size} marked known
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              setI(0);
              setFlipped(false);
            }}
            className="card rounded-md px-2 py-1.5 text-sm"
          >
            {tags.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All topics" : t}
              </option>
            ))}
          </select>
          <button
            onClick={() => downloadFile("flashcards.csv", flashcardsToCSV(deck), "text/csv")}
            className="card rounded-md px-3 py-1.5 text-sm hover:border-crimson"
          >
            Export CSV
          </button>
          <button
            onClick={() =>
              downloadFile("flashcards-anki.txt", flashcardsToTSV(deck), "text/tab-separated-values")
            }
            className="card rounded-md px-3 py-1.5 text-sm hover:border-crimson"
          >
            Export for Anki
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
        <span>
          Card {safeI + 1} / {cards.length}
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
          <div
            className="h-full bg-crimson transition-all"
            style={{ width: `${((safeI + 1) / cards.length) * 100}%` }}
          />
        </div>
      </div>

      <div
        className={`flip ${flipped ? "is-flipped" : ""} h-72 w-full cursor-pointer select-none`}
        onClick={() => setFlipped((f) => !f)}
      >
        <div className="flip-inner relative h-full w-full">
          <div className="flip-face card absolute inset-0 flex flex-col items-center justify-center rounded-2xl p-8 text-center">
            <span className="mb-2 text-xs uppercase tracking-wide text-crimson">{card.tag}</span>
            <p className="text-lg font-medium">{card.front}</p>
            {card.hint ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHint((s) => !s);
                }}
                className="mt-4 text-sm text-[var(--muted)] underline"
              >
                {showHint ? card.hint : "Show hint"}
              </button>
            ) : null}
            <span className="mt-6 text-xs text-[var(--muted)]">click to flip</span>
          </div>
          <div className="flip-face flip-back card absolute inset-0 flex items-center justify-center overflow-auto rounded-2xl p-8 text-center">
            <p className="text-base">{card.back}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button onClick={() => go(-1)} className="card rounded-md px-4 py-2 text-sm">
          ← Prev
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => mark(false)}
            className="rounded-md border border-crimson px-4 py-2 text-sm text-crimson"
          >
            Still learning
          </button>
          <button
            onClick={() => mark(true)}
            className="rounded-md bg-crimson px-4 py-2 text-sm text-white"
          >
            Got it
          </button>
        </div>
        <button onClick={() => go(1)} className="card rounded-md px-4 py-2 text-sm">
          Next →
        </button>
      </div>
    </div>
  );
}
