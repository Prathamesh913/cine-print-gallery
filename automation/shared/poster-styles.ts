import sharp from "sharp";
import { z } from "zod";

/**
 * OpenCode Go OpenAI-compatible inference endpoint and strictly pinned model.
 * The caller explicitly requires DeepSeek V4.1 Flash 1214 only — never fall
 * back to any other model or provider.
 */
export const OPENCODE_GO_CHAT_URL = "https://opencode.ai/inference/openai/v1/chat/completions";
export const OPENCODE_GO_STYLE_MODEL = "deepseek-v4.1-flash-1214";
export const DEFAULT_STYLE_MIN_CONFIDENCE = 0.65;

/**
 * Closed style vocabulary for CinePrint posters.
 * Preserves all 5 original Notion Style select options verbatim and adds
 * Painted, Collage, and Photographic.
 */
export const POSTER_STYLES = [
  "Minimalist",
  "Illustrated",
  "Painted",
  "Collage",
  "Photographic",
  "Typographic",
  "Retro",
  "Vintage",
] as const;

export type CanonicalPosterStyle = (typeof POSTER_STYLES)[number];

export const STYLE_RUBRIC: Record<CanonicalPosterStyle, string> = {
  Minimalist:
    "Simple shapes, silhouettes, generous negative space, limited palette, or one bold focal symbol (examples: Friday The 13th, Backrooms, Art of A Hit, Black Widow, Cure).",
  Illustrated:
    "Hand-drawn ink, comic, vector, or stylized illustrated artwork with clear linework or graphic rendering (examples: Hamnet, Furiosa, Mother!, The Shape of Water, Frankenstein, Everything Everywhere All at Once).",
  Painted:
    "Painterly brushwork, gouache, oil/acrylic texture, watercolor, or rich fine-art painting.",
  Collage: "Cut-and-paste, layered montage, mixed-media composition, or multi-scene mashup.",
  Photographic:
    "Photograph-driven composition, moody film stills, double exposure, or manipulated photography without heavy retro/vintage distress.",
  Typographic: "Typography or lettering itself is the primary visual centerpiece.",
  Retro:
    "Bold mid-century or 1970s-1990s throwback design, silkscreen/halftone graphics, geometric pop-art, or space-age vibe (example: 2001: A Space Odyssey).",
  Vintage:
    "Aged, distressed, classic-era archival print feel, weathered paper, or understated period look (examples: Heat, Kill Bill).",
};

export interface SingleStyleClassification {
  style: CanonicalPosterStyle;
  confidence: number;
  reason: string;
}

const singleStyleSchema = z.object({
  style: z.enum(POSTER_STYLES),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1).max(200),
});

export function isValidPosterStyle(value: string): value is CanonicalPosterStyle {
  return (POSTER_STYLES as readonly string[]).includes(value);
}

export function buildSingleStylePrompt(title: string, year?: number): string {
  const rubricLines = POSTER_STYLES.map((style) => `- ${style}: ${STYLE_RUBRIC[style]}`).join("\n");
  return [
    "Classify this movie, TV show, or game poster image into EXACTLY ONE visual style from this list:",
    rubricLines,
    "",
    `Poster: "${title}${year ? ` (${year})` : ""}"`,
    "",
    "Rules:",
    "- Base your decision strictly on the visual style of the attached image.",
    '- Reply with ONLY valid JSON (no markdown fences, no prose): {"style":"<one style from list>","confidence":<0..1>,"reason":"<short phrase>"}.',
  ].join("\n");
}

function stripObjectFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

export function parseSingleStyleResponse(rawText: string): SingleStyleClassification {
  const parsed = JSON.parse(stripObjectFences(rawText)) as unknown;
  return singleStyleSchema.parse(parsed);
}

export async function downloadPosterImageBuffer(
  url: string,
  timeoutMs = 20_000,
  fetchImpl: typeof fetch = fetch,
): Promise<Buffer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching poster image`);
    }
    return Buffer.from(await response.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

export async function resizePosterToJpegBase64(imageBuffer: Buffer): Promise<string> {
  const resized = await sharp(imageBuffer)
    .resize({ width: 512, withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();
  return resized.toString("base64");
}

export interface OpenCodeGoClassifyOptions {
  apiKey: string;
  title: string;
  year?: number;
  imageBuffer?: Buffer;
  imageUrl?: string;
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Skip sharp resize when tests pass pre-encoded JPEG bytes. */
  imageBase64?: string;
}

/**
 * Classifies one poster image via OpenCode Go's OpenAI-compatible endpoint
 * using strictly `deepseek-v4.1-flash-1214` (zero fallback to other models).
 */
export async function classifyPosterStyleViaOpenCodeGo(
  options: OpenCodeGoClassifyOptions,
): Promise<SingleStyleClassification> {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error("OPENCODE_API_KEY is required for OpenCode Go style classification");
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = options.endpoint ?? OPENCODE_GO_CHAT_URL;
  const timeoutMs = options.timeoutMs ?? 30_000;

  let base64 = options.imageBase64;
  if (!base64) {
    const buffer =
      options.imageBuffer ??
      (options.imageUrl
        ? await downloadPosterImageBuffer(options.imageUrl, timeoutMs, fetchImpl)
        : null);
    if (!buffer) {
      throw new Error("Either imageBuffer, imageUrl, or imageBase64 is required");
    }
    base64 = await resizePosterToJpegBase64(buffer);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OPENCODE_GO_STYLE_MODEL,
        temperature: 0,
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: buildSingleStylePrompt(options.title, options.year) },
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${base64}` },
              },
            ],
          },
        ],
      }),
    });

    const bodyText = await response.text();
    if (!response.ok) {
      throw new Error(
        `OpenCode Go (${OPENCODE_GO_STYLE_MODEL}) returned HTTP ${response.status}: ${bodyText.slice(0, 300)}`,
      );
    }

    const payload = JSON.parse(bodyText) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error(`OpenCode Go (${OPENCODE_GO_STYLE_MODEL}) returned empty content`);
    }

    return parseSingleStyleResponse(content);
  } finally {
    clearTimeout(timer);
  }
}
