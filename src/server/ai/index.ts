import "server-only";
import type { AnalysisProvider, Embedder, TryOnProvider } from "./types";
import { mockProvider } from "./providers/mock";
import { noneProvider } from "./providers/none";
import { claudeProvider } from "./providers/claude";
import { fashnTryOn } from "./tryon/fashn";
import { noTryOn } from "./tryon/none";
import { clipEmbedder, noEmbedder } from "./embeddings";

/**
 * Provider selection. Each can be forced with an env var; otherwise the
 * real provider is used as soon as its key is present.
 *   AI_PROVIDER         claude | mock | none   (default: claude if ANTHROPIC_API_KEY is set, else mock)
 *   TRYON_PROVIDER      fashn | none           (default: fashn if FASHN_API_KEY is set, else none)
 *   EMBEDDINGS_PROVIDER clip | none            (default: clip)
 */
const analysis: Record<string, AnalysisProvider> = { claude: claudeProvider, mock: mockProvider, none: noneProvider };
const tryOn: Record<string, TryOnProvider> = { fashn: fashnTryOn, none: noTryOn };
const embedders: Record<string, Embedder> = { clip: clipEmbedder, none: noEmbedder };

function pick<T>(registry: Record<string, T>, envName: string, fallback: string): T {
  const name = process.env[envName] || fallback;
  const p = registry[name];
  if (!p) throw new Error(`Unknown ${envName} "${name}". Options: ${Object.keys(registry).join(", ")}`);
  return p;
}

export const getAnalysisProvider = () => pick(analysis, "AI_PROVIDER", process.env.ANTHROPIC_API_KEY ? "claude" : "mock");
export const getTryOnProvider = () => pick(tryOn, "TRYON_PROVIDER", process.env.FASHN_API_KEY ? "fashn" : "none");
export const getEmbedder = () => pick(embedders, "EMBEDDINGS_PROVIDER", "clip");

export type * from "./types";
export { AiError } from "./types";
