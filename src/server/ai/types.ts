/**
 * The contract every AI provider must satisfy.
 *
 * Nothing in the app talks to a model directly: pages and actions call
 * `getAiProvider()` and receive one of these. To plug in a real model, add a
 * file in ./providers implementing `AiProvider` and register it in ./index.ts.
 */
import type { Profile, WardrobeItem } from "@/server/db/schema";

export type ImageInput = {
  key: string; // storage key
  mimeType: string;
  read: () => Promise<Buffer>;
};

/* ── 3 · Categorisation ── */
export type GarmentTags = {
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

/* ── 5 · Try-on ── */
export type TryOnResult =
  | { status: "complete"; image: Buffer; mimeType: string }
  | { status: "pending"; message: string };

export type ProviderResult<T> =
  | { status: "complete"; data: T }
  | { status: "pending"; message: string };

export interface AiProvider {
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
    wardrobe: WardrobeItem[];
    fit: GarmentFitReport | null;
  }): Promise<ProviderResult<PurchaseReport>>;

  virtualTryOn(input: {
    person: ImageInput;
    garment: ImageInput;
    profile: Profile | null;
  }): Promise<TryOnResult>;
}
