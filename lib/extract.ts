import type Anthropic from "@anthropic-ai/sdk";

const IMAGE_TYPES: Record<string, "image/png" | "image/jpeg" | "image/webp" | "image/gif"> = {
  "image/png": "image/png",
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/webp": "image/webp",
  "image/gif": "image/gif",
};

const MAX_FILE_BYTES = 25 * 1024 * 1024; // keep each request comfortably under the 32MB API limit

export type ExtractResult = {
  blocks: Anthropic.ContentBlockParam[];
  /** Human-readable notes about what was ingested, shown back to the user. */
  notes: string[];
};

function ext(name: string) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

/**
 * Convert pasted text and uploaded files into content blocks the Messages API
 * can consume. PDFs and images are passed through natively; .docx is converted
 * to text with mammoth; plain text / markdown is inlined.
 */
export async function buildSourceContent(
  pastedText: string,
  files: File[],
): Promise<ExtractResult> {
  const blocks: Anthropic.ContentBlockParam[] = [];
  const notes: string[] = [];

  const trimmed = pastedText.trim();
  if (trimmed) {
    blocks.push({ type: "text", text: `--- Pasted notes ---\n${trimmed}` });
    notes.push(`Pasted text (${trimmed.length.toLocaleString()} chars)`);
  }

  for (const file of files) {
    if (file.size === 0) continue;
    if (file.size > MAX_FILE_BYTES) {
      notes.push(`Skipped "${file.name}" — larger than 25 MB.`);
      continue;
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const e = ext(file.name);
    const mime = file.type || "";

    if (mime === "application/pdf" || e === "pdf") {
      blocks.push({
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: buf.toString("base64") },
      });
      notes.push(`PDF: ${file.name}`);
      continue;
    }

    if (IMAGE_TYPES[mime] || ["png", "jpg", "jpeg", "webp", "gif"].includes(e)) {
      const media = IMAGE_TYPES[mime] ?? (e === "png" ? "image/png" : e === "webp" ? "image/webp" : e === "gif" ? "image/gif" : "image/jpeg");
      blocks.push({
        type: "image",
        source: { type: "base64", media_type: media, data: buf.toString("base64") },
      });
      notes.push(`Image: ${file.name}`);
      continue;
    }

    if (
      e === "docx" ||
      mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const mammoth = (await import("mammoth")).default;
      const { value } = await mammoth.extractRawText({ buffer: buf });
      const text = value.trim();
      if (text) {
        blocks.push({ type: "text", text: `--- ${file.name} ---\n${text}` });
        notes.push(`Word doc: ${file.name} (${text.length.toLocaleString()} chars)`);
      } else {
        notes.push(`"${file.name}" contained no extractable text.`);
      }
      continue;
    }

    if (mime.startsWith("text/") || ["txt", "md", "markdown", "rtf", "csv"].includes(e)) {
      const text = buf.toString("utf8").trim();
      if (text) {
        blocks.push({ type: "text", text: `--- ${file.name} ---\n${text}` });
        notes.push(`Text file: ${file.name}`);
      }
      continue;
    }

    if (e === "doc") {
      notes.push(`Skipped "${file.name}" — legacy .doc isn't supported. Save as .docx or PDF.`);
      continue;
    }

    notes.push(`Skipped "${file.name}" — unsupported type (${mime || e || "unknown"}).`);
  }

  return { blocks, notes };
}
