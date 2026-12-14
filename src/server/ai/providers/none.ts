import type { AnalysisProvider } from "../types";

const pending = (what: string) => ({
  status: "pending" as const,
  message: `${what} will run once a model provider is connected.`,
});

/** Leaves every job pending. */
export const noneProvider: AnalysisProvider = {
  name: "none",
  isSample: false,
  categorizeGarment: async () => pending("Categorisation"),
  analyzeGarmentFit: async () => pending("Fit analysis"),
  evaluatePurchase: async () => pending("Wardrobe comparison"),
};
