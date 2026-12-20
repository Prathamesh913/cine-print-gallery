import { describe, expect, it } from "vitest";
import {
  POSTER_STYLES,
  buildStylePrompt,
  extractOpenCodeText,
  parseStyleResponse,
} from "../scripts/poster-styles";
import { parseClassifyFlags } from "../scripts/classify-poster-styles";

describe("poster-styles helpers", () => {
  it("extracts text events from OpenCode NDJSON output", () => {
    const stdout = [
      JSON.stringify({ type: "step_start", part: {} }),
      JSON.stringify({ type: "text", part: { text: '[{"id":"a","style":"Minimalist",' } }),
      JSON.stringify({ type: "text", part: { text: '"confidence":0.9,"reason":"Clean silhouette"}]' } }),
      JSON.stringify({ type: "step_finish", part: {} }),
    ].join("\n");

    expect(extractOpenCodeText(stdout)).toContain('"Minimalist"');
  });

  it("parses and validates a fenced JSON array in expected ID order", () => {
    const raw = JSON.stringify({
      type: "text",
      part: {
        text: [
          "```json",
          JSON.stringify([
            { id: "p2", style: "Painted", confidence: 0.88, reason: "Oil brush strokes" },
            { id: "p1", style: "Retro", confidence: 0.92, reason: "Halftone silkscreen" },
          ]),
          "```",
        ].join("\n"),
      },
    });

    const parsed = parseStyleResponse(raw, ["p1", "p2"]);
    expect(parsed.map((item) => item.id)).toEqual(["p1", "p2"]);
    expect(parsed[0].style).toBe("Retro");
    expect(parsed[1].style).toBe("Painted");
  });

  it("rejects unknown style labels", () => {
    const raw = JSON.stringify([
      { id: "p1", style: "Cyberpunk", confidence: 0.9, reason: "Neon" },
    ]);
    expect(() => parseStyleResponse(raw, ["p1"])).toThrow();
  });

  it("rejects responses missing an expected poster ID", () => {
    const raw = JSON.stringify([
      { id: "p1", style: "Minimalist", confidence: 0.8, reason: "Negative space" },
    ]);
    expect(() => parseStyleResponse(raw, ["p1", "p2"])).toThrow(/omitted poster IDs/i);
  });

  it("builds a prompt containing every canonical style and filename", () => {
    const prompt = buildStylePrompt([
      { id: "abc", title: "Heat", year: 1995, filename: "01_abc.jpg" },
    ]);
    for (const style of POSTER_STYLES) {
      expect(prompt).toContain(style);
    }
    expect(prompt).toContain('file="01_abc.jpg"');
    expect(prompt).toContain('id="abc"');
  });

  it("parses classifier CLI flags with safe dry-run defaults", () => {
    expect(parseClassifyFlags([])).toMatchObject({
      apply: false,
      overwrite: false,
      batchSize: 8,
      minConfidence: 0.65,
      limit: null,
    });

    expect(
      parseClassifyFlags([
        "--apply",
        "--overwrite",
        "--batch-size",
        "6",
        "--min-confidence",
        "0.7",
        "--limit",
        "12",
      ]),
    ).toMatchObject({
      apply: true,
      overwrite: true,
      batchSize: 6,
      minConfidence: 0.7,
      limit: 12,
    });
  });
});
