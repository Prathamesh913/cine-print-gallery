import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";

import {
  OPENCODE_GO_STYLE_MODEL,
  POSTER_STYLES,
  STYLE_RUBRIC,
  isValidPosterStyle,
  type CanonicalPosterStyle,
} from "../automation/shared/poster-styles.js";

export {
  POSTER_STYLES,
  STYLE_RUBRIC,
  isValidPosterStyle,
  type CanonicalPosterStyle,
};

export const DEFAULT_STYLE_MODEL = `opencode-go/${OPENCODE_GO_STYLE_MODEL.replace(/-1214$/, "")}`;
export const DEFAULT_BATCH_SIZE = 8;
export const DEFAULT_MIN_CONFIDENCE = 0.65;

export interface StyleClassificationInput {
  id: string;
  title: string;
  year?: number;
  imageUrl: string;
}

export interface StyleClassificationResult {
  id: string;
  style: CanonicalPosterStyle;
  confidence: number;
  reason: string;
}

const styleResultSchema = z.object({
  id: z.string().min(1),
  style: z.enum(POSTER_STYLES),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1).max(200),
});

const styleResponseSchema = z.array(styleResultSchema);

/** Build the classification prompt mapping attached filenames back to IDs. */
export function buildStylePrompt(
  items: Array<{ id: string; title: string; year?: number; filename: string }>,
): string {
  const rubricLines = POSTER_STYLES.map((style) => `- ${style}: ${STYLE_RUBRIC[style]}`).join("\n");
  const itemLines = items
    .map(
      (item, index) =>
        `${index + 1}. file="${item.filename}" | id="${item.id}" | title="${item.title}${item.year ? ` (${item.year})` : ""}"`,
    )
    .join("\n");

  return [
    "Classify each attached movie, TV show, or game poster image into EXACTLY ONE visual style from this list:",
    rubricLines,
    "",
    "Attached posters:",
    itemLines,
    "",
    "Rules:",
    "- Do NOT use any tools.",
    "- Base your decision strictly on the visual style of each attached image.",
    "- Reply with ONLY a valid JSON array (no markdown fences, no prose).",
    '- Each element must be: {"id":"<exact id>","style":"<one style from list>","confidence":<0..1>,"reason":"<short phrase>"}.',
    `- Return exactly ${items.length} elements, one for each attached poster.`,
  ].join("\n");
}

/** Extract the final assistant text payload from OpenCode `--format json` NDJSON output. */
export function extractOpenCodeText(stdout: string): string {
  const texts: string[] = [];
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("{")) continue;
    try {
      const event = JSON.parse(line) as { type?: string; part?: { text?: unknown } };
      if (event.type === "text" && typeof event.part?.text === "string") {
        texts.push(event.part.text);
      }
    } catch {
      // Ignore non-JSON log lines.
    }
  }
  return texts.join("\n").trim();
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start !== -1 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

/** Parse and validate a batch response, ensuring every expected ID is covered. */
export function parseStyleResponse(
  rawOutput: string,
  expectedIds: string[],
): StyleClassificationResult[] {
  const textPayload = extractOpenCodeText(rawOutput) || rawOutput;
  const jsonText = stripJsonFences(textPayload);
  const parsed = JSON.parse(jsonText) as unknown;
  const results = styleResponseSchema.parse(parsed);

  const byId = new Map<string, StyleClassificationResult>();
  for (const entry of results) {
    byId.set(entry.id, entry);
  }

  const missing = expectedIds.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new Error(`Classifier omitted poster IDs: ${missing.join(", ")}`);
  }

  return expectedIds.map((id) => byId.get(id)!);
}

async function downloadThumbnail(url: string, destPath: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${url}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await sharp(buffer)
      .resize({ width: 512, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toFile(destPath);
  } finally {
    clearTimeout(timer);
  }
}

function runOpenCode(args: string[], timeoutMs = 180_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("opencode", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGTERM");
      reject(new Error(`opencode timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`opencode exited with code ${code}: ${stderr.trim() || stdout.trim()}`));
        return;
      }
      resolve(stdout);
    });
  });
}

function safeFileSegment(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 48) || "poster";
}

export interface ClassifyBatchOptions {
  model?: string;
  retries?: number;
}

/**
 * Downloads resized 512px JPEG thumbnails for a batch of posters and runs a
 * single archived OpenCode session to classify all of them at once.
 */
export async function classifyPosterBatch(
  items: StyleClassificationInput[],
  options: ClassifyBatchOptions = {},
): Promise<{
  results: StyleClassificationResult[];
  failed: Array<{ id: string; title: string; error: string }>;
}> {
  if (items.length === 0) return { results: [], failed: [] };

  const model = options.model ?? DEFAULT_STYLE_MODEL;
  const maxAttempts = (options.retries ?? 1) + 1;
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cineprint-styles-"));

  try {
    const prepared: Array<StyleClassificationInput & { filename: string; filePath: string }> = [];
    const failed: Array<{ id: string; title: string; error: string }> = [];

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const filename = `${String(i + 1).padStart(2, "0")}_${safeFileSegment(item.id)}.jpg`;
      const filePath = path.join(tempDir, filename);
      try {
        await downloadThumbnail(item.imageUrl, filePath);
        prepared.push({ ...item, filename, filePath });
      } catch (err) {
        failed.push({
          id: item.id,
          title: item.title,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    if (prepared.length === 0) {
      return { results: [], failed };
    }

    const prompt = buildStylePrompt(prepared);
    const args: string[] = ["run", "--archived", "--model", model, "--format", "json"];
    for (const item of prepared) {
      args.push("--file", item.filePath);
    }
    args.push(prompt);

    const expectedIds = prepared.map((item) => item.id);
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const stdout = await runOpenCode(args);
        const results = parseStyleResponse(stdout, expectedIds);
        return { results, failed };
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
