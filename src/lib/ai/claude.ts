import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod/v4";

export const MODEL = "claude-opus-5-6";

/** AI features switch on when this is set; until then the site uses its rule-based matching. */
export function isClaudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | undefined;

export function claudeClient(): Anthropic {
  client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

/** One structured request to Claude. Throws if the reply is refused, cut off or off-schema. */
export async function askClaude<S extends z.ZodType>(params: {
  schema: S;
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  effort: "low" | "medium" | "high";
}): Promise<z.infer<S>> {
  const response = await claudeClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: params.system,
    messages: [{ role: "user", content: params.content }],
    output_config: { effort: params.effort, format: betaZodOutputFormat(params.schema) },
  });
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error(`Claude returned no usable output (${response.stop_reason})`);
  }
  return response.parsed_output;
}
