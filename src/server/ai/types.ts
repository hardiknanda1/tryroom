/**
 * The contracts every AI provider must satisfy.
 *
 * Nothing in the app talks to a model directly: pipelines call
 * `getAnalysisProvider()`, `getTryOnProvider()` and `getEmbedder()` from
 * ./index.ts and receive one of these. Each can be swapped independently.
 */
import type { Profile, WardrobeItem } from "@/server/db/schema";

export type ImageInput = {
  key: string; // storage key
  mimeType: string;
  read: () => Promise<Buffer>;
};

/* ── 3 · Categorisation ── */
export type GarmentTags = {
  name: string;
  category: string;
  colour: string;
  pattern: string;
  style: string;
  season?: string;
  confidence: number; // 0–1
};

/* ── 2 · Outfit analysis ── */
export type FitDimension = {
  score: number; // 0–100
  summary: string;
};

export type GarmentFitReport = {
  proportions: FitDimension;
  colour: FitDimension;
  style: FitDimension;
  overall: number; // 0–100
  reasoning: string[];
  stylingNotes: string[];
};

/* ── 4 · Purchase intelligence ── */
export type PurchaseReport = {
  verdict: "buy" | "consider" | "skip";
  headline: string;
  reasoning: string[];
  pairings: { itemId: string; note: string }[];
  similar: { itemId: string; similarity: number; note: string }[];
  addsValue: { score: number; summary: string };
  newOutfitCount: number;
};

/** A wardrobe piece offered to the purchase evaluator, with its image similarity to the candidate. */
export type WardrobeCandidate = {
  item: WardrobeItem;
  similarity: number | null; // cosine similarity of image embeddings, when available
};

export type ProviderResult<T> =
  | { status: "complete"; data: T }
  | { status: "pending"; message: string };

/** Thrown when a model declines or returns something unusable; the message is shown to the user. */
export class AiError extends Error {}

export interface AnalysisProvider {
  readonly name: string;
  /** True when results are illustrative rather than produced by a model. */
  readonly isSample: boolean;

  categorizeGarment(image: ImageInput): Promise<ProviderResult<GarmentTags>>;

  analyzeGarmentFit(input: {
    image: ImageInput;
    profile: Profile | null;
  }): Promise<ProviderResult<GarmentFitReport>>;

  evaluatePurchase(input: {
    image: ImageInput;
    profile: Profile | null;
    /** A shortlist of the wardrobe, most relevant first. `wardrobeSize` is the full count. */
    candidates: WardrobeCandidate[];
    wardrobeSize: number;
    fit: GarmentFitReport | null;
    /** What the user typed about the listing, if anything. */
    listing?: { title?: string | null; retailer?: string | null; priceCents?: number | null };
  }): Promise<ProviderResult<PurchaseReport>>;
}

/* ── 5 · Try-on ── */
export type TryOnStart =
  | { status: "started"; jobId: string }
  | { status: "pending"; message: string };

export type TryOnPoll =
  | { status: "processing" }
  | { status: "complete"; image: Buffer; mimeType: string }
  | { status: "failed"; message: string };

export interface TryOnProvider {
  readonly name: string;
  start(input: { person: ImageInput; garment: ImageInput; profile: Profile | null }): Promise<TryOnStart>;
  poll(jobId: string): Promise<TryOnPoll>;
}

/* ── Image embeddings (similarity, duplicates, retrieval) ── */
export interface Embedder {
  readonly name: string;
  /** Returns a unit-length vector, or null when embeddings are disabled. */
  embed(image: ImageInput): Promise<number[] | null>;
}
