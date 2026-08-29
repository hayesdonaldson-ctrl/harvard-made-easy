import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

/** Lazily construct the client so `next build` doesn't need a key present. */
export function getAnthropic(): Anthropic {
  assertKey();
  if (!_client) _client = new Anthropic();
  return _client;
}

/** Most capable by default; override with ANTHROPIC_MODEL. */
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5";

export function assertKey() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Copy .env.local.example to .env.local, add your key, and restart the dev server.",
    );
  }
}
