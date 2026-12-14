import "server-only";
import type { AiProvider } from "./types";
import { mockProvider } from "./providers/mock";
import { noneProvider } from "./providers/none";

const registry: Record<string, AiProvider> = {
  mock: mockProvider,
  none: noneProvider,
  // openai: openAiProvider, replicate: replicateProvider, …
};

export function getAiProvider(): AiProvider {
  const name = process.env.AI_PROVIDER ?? "mock";
  const provider = registry[name];
  if (!provider) throw new Error(`Unknown AI_PROVIDER "${name}". Registered: ${Object.keys(registry).join(", ")}`);
  return provider;
}

export type * from "./types";
