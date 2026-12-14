import type { AiProvider, GarmentFitReport, PurchaseReport } from "../types";

/**
 * Deterministic sample output so every screen can be designed and reviewed
 * before a model exists. It does not look at the image. Results are flagged
 * `isSample` and the UI labels them as such.
 */
function seeded(key: string) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const mockProvider: AiProvider = {
  name: "mock",
  isSample: true,

  async categorizeGarment() {
    // Categorisation is left to the user in preview mode.
    return { status: "pending", message: "Tag this piece yourself, or connect a model to do it automatically." };
  },

  async analyzeGarmentFit({ image }) {
    const r = seeded(image.key);
    const s = () => Math.round(55 + r() * 40);
    const proportions = s(), colour = s(), style = s();
    const data: GarmentFitReport = {
      proportions: {
        score: proportions,
        summary: "The cut sits at the natural waist and balances shoulder and hip width.",
      },
      colour: {
        score: colour,
        summary: "A mid-depth neutral that stays close to your recorded undertone.",
      },
      style: {
        score: style,
        summary: "Consistent with the minimal, tailored direction in your profile.",
      },
      overall: Math.round((proportions + colour + style) / 3),
      reasoning: [
        "Vertical lines in the garment lengthen the torso relative to your height.",
        "The neckline echoes the shape recorded for your face rather than competing with it.",
        "Fabric weight appears structured enough to hold its line without adding volume.",
      ],
      stylingNotes: [
        "Half-tuck to define the waist.",
        "Keep accessories in the same temperature as the garment.",
      ],
    };
    return { status: "complete", data };
  },

  async evaluatePurchase({ image, wardrobe, fit }) {
    const r = seeded(image.key + ":p");
    const shuffled = [...wardrobe].sort(() => r() - 0.5);
    const pairings = shuffled.slice(0, Math.min(4, shuffled.length)).map((w) => ({
      itemId: w.id,
      note: w.name
        ? `Pairs with your ${w.name.toLowerCase()}`
        : [w.colour, w.category].some(Boolean)
          ? `Pairs with your ${[w.colour, w.category].filter(Boolean).join(" ").toLowerCase()}`
          : "Works as a pairing",
    }));
    const similar = shuffled.slice(4, 5).map((w) => ({
      itemId: w.id,
      similarity: Math.round(60 + r() * 30) / 100,
      note: "Similar silhouette and colour family.",
    }));
    const value = Math.round(40 + r() * 55);
    const overall = fit?.overall ?? 70;
    const score = (value + overall) / 2;
    const verdict: PurchaseReport["verdict"] = score >= 75 ? "buy" : score >= 60 ? "consider" : "skip";
    const data: PurchaseReport = {
      verdict,
      headline:
        verdict === "buy"
          ? "A strong addition that works hard with what you own."
          : verdict === "consider"
            ? "Good on you, but overlaps with pieces you already wear."
            : "Your wardrobe already covers this role.",
      reasoning: [
        pairings.length
          ? `Creates outfits with ${pairings.length} pieces already in your wardrobe.`
          : "Your wardrobe is empty, so pairings can't be assessed yet.",
        similar.length
          ? "There is one close match in your wardrobe; consider whether this replaces it."
          : "No near-duplicates found.",
        `Fit and colour score ${overall}/100 against your profile.`,
      ],
      pairings,
      similar,
      addsValue: { score: value, summary: "Fills a gap in mid-weight layering for transitional seasons." },
      newOutfitCount: pairings.length * 2 + Math.round(r() * 3),
    };
    return { status: "complete", data };
  },

  async virtualTryOn() {
    return {
      status: "pending",
      message: "Try-on rendering needs an image model. The request is saved and will render once one is connected.",
    };
  },
};
