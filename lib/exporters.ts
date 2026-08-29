import type { FlashcardDeck, PracticeTest, StudyGuide } from "./schemas";

export function downloadFile(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvCell(s: string) {
  return `"${s.replace(/"/g, '""')}"`;
}

/** Anki / Quizlet import: one card per line, tab-separated. */
export function flashcardsToTSV(deck: FlashcardDeck): string {
  return deck.cards.map((c) => [c.front, c.back, c.tag].map((x) => x.replace(/\t|\n/g, " ")).join("\t")).join("\n");
}

export function flashcardsToCSV(deck: FlashcardDeck): string {
  const rows = [["Front", "Back", "Hint", "Tag"]];
  for (const c of deck.cards) rows.push([c.front, c.back, c.hint, c.tag]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

export function studyGuideToMarkdown(g: StudyGuide): string {
  const lines: string[] = [`# ${g.title}`, "", g.overview, ""];
  for (const s of g.sections) {
    lines.push(`## ${s.heading}`, "", s.summary, "");
    if (s.key_points.length) {
      lines.push("**Key points**", "");
      for (const p of s.key_points) lines.push(`- ${p}`);
      lines.push("");
    }
    if (s.key_terms.length) {
      lines.push("**Key terms**", "");
      for (const t of s.key_terms) lines.push(`- **${t.term}** — ${t.definition}`);
      lines.push("");
    }
  }
  if (g.connections.length) {
    lines.push("## Connections", "");
    for (const c of g.connections) lines.push(`- ${c}`);
    lines.push("");
  }
  if (g.likely_exam_topics.length) {
    lines.push("## Likely exam topics", "");
    for (const t of g.likely_exam_topics) lines.push(`- ${t}`);
    lines.push("");
  }
  return lines.join("\n");
}

export function practiceTestToMarkdown(t: PracticeTest, withAnswers: boolean): string {
  const lines: string[] = [`# ${t.title}`, "", `_${t.instructions}_`, ""];
  t.questions.forEach((q, i) => {
    lines.push(`### ${i + 1}. (${q.points} pt${q.points === 1 ? "" : "s"}) ${q.prompt}`, "");
    if (q.kind === "multiple_choice") {
      q.options.forEach((o, j) => lines.push(`- ${String.fromCharCode(65 + j)}. ${o}`));
      lines.push("");
    }
    if (withAnswers) {
      lines.push(`**Answer:** ${q.answer}`, "", `**Why:** ${q.explanation}`, "");
      if (q.rubric) lines.push(`**Rubric:** ${q.rubric}`, "");
    }
  });
  return lines.join("\n");
}
