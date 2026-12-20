import { describe, expect, it, vi } from "vitest";
import {
  OPENCODE_GO_CHAT_URL,
  OPENCODE_GO_STYLE_MODEL,
  classifyPosterStyleViaOpenCodeGo,
  parseSingleStyleResponse,
} from "./poster-styles";

describe("OpenCode Go poster style classifier", () => {
  it("pins strictly to deepseek-v4.1-flash-1214", () => {
    expect(OPENCODE_GO_STYLE_MODEL).toBe("deepseek-v4.1-flash-1214");
    expect(OPENCODE_GO_CHAT_URL).toBe("https://opencode.ai/inference/openai/v1/chat/completions");
  });

  it("sends Bearer auth, pinned model, and base64 image to OpenCode Go", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  style: "Illustrated",
                  confidence: 0.92,
                  reason: "Bold ink linework",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const result = await classifyPosterStyleViaOpenCodeGo({
      apiKey: "test-opencode-key",
      title: "Elden Ring",
      year: 2022,
      imageBase64: "ZmFrZQ==",
      fetchImpl,
    });

    expect(result).toEqual({
      style: "Illustrated",
      confidence: 0.92,
      reason: "Bold ink linework",
    });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(OPENCODE_GO_CHAT_URL);
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer test-opencode-key",
    );
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{ content: Array<{ type: string; image_url?: { url: string } }> }>;
    };
    expect(body.model).toBe("deepseek-v4.1-flash-1214");
    expect(body.messages[0].content[1]).toEqual({
      type: "image_url",
      image_url: { url: "data:image/jpeg;base64,ZmFrZQ==" },
    });
  });

  it("fails loudly on API errors without falling back to another model", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("model unavailable", { status: 503 }),
    );

    await expect(
      classifyPosterStyleViaOpenCodeGo({
        apiKey: "test-opencode-key",
        title: "Heat",
        imageBase64: "ZmFrZQ==",
        fetchImpl,
      }),
    ).rejects.toThrow(/deepseek-v4\.1-flash-1214.*503/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects missing API key and unknown styles", async () => {
    await expect(
      classifyPosterStyleViaOpenCodeGo({
        apiKey: "   ",
        title: "Heat",
        imageBase64: "ZmFrZQ==",
      }),
    ).rejects.toThrow(/OPENCODE_API_KEY/);

    expect(() =>
      parseSingleStyleResponse(
        JSON.stringify({ style: "Cyberpunk", confidence: 0.9, reason: "Neon" }),
      ),
    ).toThrow();
  });
});
