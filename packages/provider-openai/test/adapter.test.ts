import { describe, expect, it } from "vitest";
import { OpenAIResponsesAdapter } from "../src/index.js";

const request = {
  model: "gpt-test",
  messages: [
    { role: "system" as const, content: [{ type: "text" as const, text: "System" }] },
    { role: "user" as const, content: [{ type: "text" as const, text: "Hello" }] },
  ],
  config: { maxOutputTokens: 512 },
};

describe("OpenAIResponsesAdapter", () => {
  it("declares supported and unsupported metadata capture explicitly", () => {
    expect(new OpenAIResponsesAdapter().descriptor.capabilities).toEqual({
      returned_model_metadata: "supported",
      model_version_metadata: "unsupported",
      provider_request_id: "supported",
      provider_response_id: "supported",
      service_tier_metadata: "supported",
      token_usage: "supported",
    });
  });

  it("prepares a direct Responses request without embedding credentials", () => {
    const prepared = new OpenAIResponsesAdapter().prepare(request);
    expect(prepared.url).toBe("https://api.openai.com/v1/responses");
    expect(prepared.auth).toEqual({
      kind: "bearer",
      credentialName: "OPENAI_API_KEY",
    });
    expect(prepared.body).not.toContain("OPENAI_API_KEY");
  });

  it("normalizes response identifiers and output text", () => {
    const adapter = new OpenAIResponsesAdapter();
    const normalized = adapter.parse(
      {
        url: "https://api.openai.com/v1/responses",
        method: "POST",
        status: 200,
        requestHeaders: {},
        responseHeaders: { "x-request-id": "req_123" },
        requestBody: "{}",
        responseBody: JSON.stringify({
          id: "resp_123",
          model: "gpt-test-2026-09-01",
          output_text: "hello",
          usage: { input_tokens: 2, output_tokens: 3, total_tokens: 5 },
        }),
        startedAt: "2026-09-23T00:00:00.000Z",
        completedAt: "2026-09-23T00:00:01.000Z",
      },
      request,
    );

    expect(normalized.providerRequestId).toBe("req_123");
    expect(normalized.providerResponseId).toBe("resp_123");
    expect(normalized.returnedModel).toBe("gpt-test-2026-09-01");
    expect(normalized.content[0]).toEqual({ type: "text", text: "hello" });
  });

  it("supports SSE streaming, reasoning summary extraction, and omits temperature on o3-pro/gpt-5-pro", () => {
    const adapter = new OpenAIResponsesAdapter({ stream: true });
    const prepared = adapter.prepare({
      model: "o3-pro-2025-06-10",
      messages: [{ role: "user", content: [{ type: "text", text: "Draw SVG" }] }],
      config: { maxOutputTokens: 4096, temperature: 0.7, reasoningEffort: "high" },
    });
    const parsedBody = JSON.parse(prepared.body ?? "{}") as Record<string, unknown>;
    expect(parsedBody.stream).toBe(true);
    expect(parsedBody.max_output_tokens).toBe(4096);
    expect(parsedBody.reasoning).toEqual({ effort: "high" });
    expect(parsedBody.temperature).toBeUndefined();
    expect(prepared.headers.accept).toBe("text/event-stream");

    const sseBody = [
      "event: response.reasoning_summary_text.delta",
      `data: ${JSON.stringify({ type: "response.reasoning_summary_text.delta", delta: "Plan wheel geometry." })}`,
      "",
      "event: response.output_text.delta",
      `data: ${JSON.stringify({ type: "response.output_text.delta", delta: "<svg><circle r='3'/></svg>" })}`,
      "",
      "event: response.completed",
      `data: ${JSON.stringify({
        type: "response.completed",
        response: {
          id: "resp_o3pro_1",
          model: "o3-pro-2025-06-10",
          status: "completed",
          usage: { input_tokens: 15, output_tokens: 40, total_tokens: 55 },
        },
      })}`,
      "",
    ].join("\n");

    const normalized = adapter.parse(
      {
        url: prepared.url,
        method: "POST",
        status: 200,
        requestHeaders: { authorization: "[REDACTED]" },
        responseHeaders: {
          "content-type": "text/event-stream; charset=utf-8",
          "x-request-id": "req_o3pro_1",
        },
        requestBody: prepared.body ?? "",
        responseBody: sseBody,
        startedAt: "2026-12-02T00:00:00.000Z",
        completedAt: "2026-12-02T00:00:02.000Z",
      },
      {
        model: "o3-pro-2025-06-10",
        messages: [{ role: "user", content: [{ type: "text", text: "Draw SVG" }] }],
      },
    );

    expect(normalized.returnedModel).toBe("o3-pro-2025-06-10");
    expect(normalized.providerResponseId).toBe("resp_o3pro_1");
    expect(normalized.content[0]).toEqual({
      type: "text",
      text: "<svg><circle r='3'/></svg>",
    });
    expect(normalized.providerMetadata?.reasoningContent).toBe("Plan wheel geometry.");
    expect(normalized.providerMetadata?.finishReason).toBe("stop");
    expect(normalized.usage?.totalTokens).toBe(55);
  });
});
