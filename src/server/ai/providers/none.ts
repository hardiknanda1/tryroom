import type { AiProvider } from "../types";

const pending = (what: string) => ({
  status: "pending" as const,
  message: `${what} will run once a model provider is connected.`,
});

/** Leaves every job pending. Use this in production until real models are wired. */
export const noneProvider: AiProvider = {
  name: "none",
  isSample: false,
  categorizeGarment: async () => pending("Categorisation"),
  analyzeGarmentFit: async () => pending("Fit analysis"),
  evaluatePurchase: async () => pending("Wardrobe comparison"),
  virtualTryOn: async () => pending("Try-on rendering"),
};
