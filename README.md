# Harvard Made Easy

Turn lecture notes, textbook pages, or an entire syllabus into **flashcards**, a
**comprehensive study guide**, or a **graded practice test** — powered by Claude.

## Features

- **Inputs:** pasted text, PDF, Word (`.docx`), plain text / markdown, and photos of
  handwritten or printed notes (read with Claude's vision).
- **Flashcards:** flip-card review UI, "still learning / got it" tracking, topic filter,
  and one-click export to CSV or Anki-compatible TSV.
- **Study guide:** structured sections with summaries, key points, key terms,
  cross-topic connections, and likely exam topics. Download as Markdown.
- **Practice test:** multiple choice + short answer + essay. Multiple choice is graded
  instantly; free-response answers are graded by Claude against a rubric with
  per-question feedback and a final score. Export a blank copy or an answer key.

## Setup

Requires Node.js 18.18+ (Node 22 recommended).

```bash
npm install
cp .env.local.example .env.local   # then paste your Anthropic API key
npm run dev
```

Open http://localhost:3000.

### Environment

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes | — | From https://console.anthropic.com/settings/keys |
| `ANTHROPIC_MODEL` | no | `claude-opus-5` | Set to `claude-sonnet-5` for faster, cheaper runs |

## How it works

- `app/api/generate` — accepts the source material as multipart form data, converts each
  input into Claude content blocks (`lib/extract.ts`), and asks Claude for a
  schema-constrained response via structured outputs (`lib/schemas.ts`).
- `app/api/grade` — grades a completed practice test. Multiple choice is scored locally;
  free-response answers are sent to Claude with the model answer and rubric.

## Deploying

Any Node host works (`npm run build && npm start`). On Vercel, set `ANTHROPIC_API_KEY`
in project settings. Generation can take 30–90s, so make sure your platform's function
timeout is generous (the routes request up to 300s).
