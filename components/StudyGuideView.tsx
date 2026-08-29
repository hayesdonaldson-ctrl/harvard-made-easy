"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { StudyGuide } from "@/lib/schemas";
import { downloadFile, studyGuideToMarkdown } from "@/lib/exporters";

export default function StudyGuideView({ guide }: { guide: StudyGuide }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{guide.title}</h2>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">{guide.overview}</p>
        </div>
        <button
          onClick={() =>
            downloadFile("study-guide.md", studyGuideToMarkdown(guide), "text/markdown")
          }
          className="card shrink-0 rounded-md px-3 py-1.5 text-sm hover:border-crimson"
        >
          Download .md
        </button>
      </div>

      {guide.sections.map((s, i) => (
        <section key={i} className="card rounded-xl p-5">
          <h3 className="text-lg font-semibold text-crimson">{s.heading}</h3>
          <div className="prose prose-sm mt-2 max-w-none dark:prose-invert">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{s.summary}</ReactMarkdown>
          </div>

          {s.key_points.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Key points
              </p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {s.key_points.map((p, j) => (
                  <li key={j}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {s.key_terms.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Key terms
              </p>
              <dl className="mt-1 space-y-1 text-sm">
                {s.key_terms.map((t, j) => (
                  <div key={j}>
                    <dt className="inline font-semibold">{t.term}</dt>
                    <dd className="inline"> — {t.definition}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        {guide.connections.length > 0 && (
          <section className="card rounded-xl p-5">
            <h3 className="font-semibold">Connections</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {guide.connections.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </section>
        )}
        {guide.likely_exam_topics.length > 0 && (
          <section className="card rounded-xl p-5">
            <h3 className="font-semibold">Likely exam topics</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {guide.likely_exam_topics.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
