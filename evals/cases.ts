/**
 * The test set for the analysis prompts. Photos are in ./images (CC0, see
 * images/SOURCES.md). The expected verdicts are a stylist's judgement, not
 * ground truth: where two answers are defensible, both are accepted. Review
 * them, and add cases whenever a real result looks wrong.
 */
import type { Profile } from "@/server/db/schema";

export type Verdict = "buy" | "consider" | "skip";

/* ── Wardrobe pieces and candidates ── */

export type Piece = {
  name: string;
  category: string;
  colour: string;
  pattern: string;
  style: string;
  season: string;
  /** Extra answers that count as right when auto-tagging (the photo is ambiguous). */
  alsoCategory?: string[];
  alsoColour?: string[];
};

const p = (name: string, category: string, colour: string, pattern: string, style: string, season: string, also: Pick<Piece, "alsoCategory" | "alsoColour"> = {}): Piece => ({ name, category, colour, pattern, style, season, ...also });

/** Keyed by image file name (without .jpg). */
export const PIECES: Record<string, Piece> = {
  // Wardrobe A
  "a-navy-quilted-jacket": p("Navy quilted jacket", "Outerwear", "Navy", "Texture", "Classic", "Autumn / Winter", { alsoColour: ["Blue"], alsoCategory: [] }),
  "a-brown-leather-jacket": p("Brown leather jacket", "Outerwear", "Brown", "Solid", "Classic", "Autumn / Winter", { alsoColour: ["Black"] }),
  "a-olive-shirt": p("Olive short-sleeve shirt", "Shirts", "Olive", "Solid", "Relaxed", "Spring / Summer", { alsoColour: ["Green"] }),
  "a-black-shirt": p("Black short-sleeve shirt", "Shirts", "Black", "Solid", "Minimal", "Spring / Summer", { alsoColour: ["Charcoal"] }),
  "a-pale-blue-shirt": p("Pale blue oxford shirt", "Shirts", "Blue", "Solid", "Classic", "All season", { alsoColour: ["Green", "White"] }),
  "a-navy-knit": p("Navy crew-neck jumper", "Knitwear", "Navy", "Solid", "Minimal", "Autumn / Winter", { alsoColour: ["Black"], alsoCategory: ["Tops"] }),
  "a-mustard-vneck": p("Mustard V-neck jumper", "Knitwear", "Yellow", "Solid", "Classic", "Autumn / Winter", { alsoColour: ["Camel"], alsoCategory: ["Tops"] }),
  "a-black-rollneck": p("Black roll-neck jumper", "Knitwear", "Black", "Solid", "Minimal", "Autumn / Winter", { alsoColour: ["Charcoal"], alsoCategory: ["Tops"] }),
  "a-dark-jeans": p("Dark straight jeans", "Jeans", "Navy", "Solid", "Classic", "All season", { alsoColour: ["Blue"] }),
  "a-taupe-trousers": p("Taupe tailored trousers", "Trousers", "Brown", "Solid", "Tailored", "All season", { alsoColour: ["Grey", "Charcoal", "Olive"], alsoCategory: ["Tailoring"] }),
  "a-sage-chinos": p("Sage slim chinos", "Trousers", "Olive", "Solid", "Classic", "Spring / Summer", { alsoColour: ["Green", "Grey"] }),
  "a-brown-boots": p("Brown leather chukka boots", "Shoes", "Brown", "Solid", "Classic", "Autumn / Winter", { alsoColour: ["Black"] }),
  "a-white-trainers": p("White leather trainers", "Shoes", "White", "Solid", "Sporty", "All season", { alsoColour: ["Ivory"] }),
  "a-breton-tee": p("Breton stripe T-shirt", "Tops", "White", "Stripe", "Classic", "Spring / Summer", { alsoColour: ["Navy", "Black", "Ivory"] }),

  // Wardrobe B
  "b-black-aline-skirt": p("Black pleated A-line skirt", "Skirts", "Black", "Solid", "Classic", "All season", { alsoColour: ["Charcoal"] }),
  "b-navy-pencil-skirt": p("Navy pencil skirt", "Skirts", "Navy", "Solid", "Tailored", "All season", { alsoColour: ["Charcoal", "Grey", "Blue"] }),
  "b-black-dress": p("Black flared-sleeve dress", "Dresses", "Black", "Solid", "Romantic", "All season", { alsoColour: ["Charcoal"] }),
  "b-blush-dress": p("Blush ruched sheath dress", "Dresses", "Pink", "Solid", "Classic", "Spring / Summer", { alsoColour: ["Ivory"] }),
  "b-burgundy-coat": p("Burgundy quilted long coat", "Outerwear", "Burgundy", "Texture", "Classic", "Autumn / Winter", { alsoColour: ["Red"] }),
  "b-cobalt-blouse": p("Cobalt jersey blouse", "Tops", "Blue", "Solid", "Romantic", "All season", { alsoColour: ["Navy"], alsoCategory: ["Knitwear", "Shirts"] }),
  "b-red-rollneck": p("Red roll-neck top", "Tops", "Red", "Solid", "Classic", "Autumn / Winter", { alsoColour: ["Pink"], alsoCategory: ["Knitwear"] }),
  "b-lilac-cardigan": p("Lilac cropped cardigan", "Knitwear", "Lilac", "Solid", "Romantic", "Spring / Summer", { alsoColour: ["Grey", "Pink"], alsoCategory: ["Tops"] }),
  "b-brown-flats": p("Brown leather ballet flats", "Shoes", "Brown", "Solid", "Classic", "All season", { alsoColour: ["Black"] }),
  "b-white-flats": p("White pointed flats", "Shoes", "White", "Solid", "Classic", "Spring / Summer", { alsoColour: ["Ivory"] }),
  "b-black-trousers": p("Black slim trousers", "Trousers", "Black", "Solid", "Tailored", "All season", { alsoColour: ["Charcoal"], alsoCategory: ["Tailoring"] }),

  // Candidates (also used for tagging)
  "c-navy-quilted-jacket-2": p("Navy quilted jacket", "Outerwear", "Navy", "Texture", "Classic", "Autumn / Winter", { alsoColour: ["Blue", "Green"] }),
  "c-stone-trench": p("Stone belted trench", "Outerwear", "Ivory", "Solid", "Classic", "Spring / Summer", { alsoColour: ["Grey", "White", "Camel"] }),
  "c-coral-graphic-sweat": p("Coral graphic sweatshirt", "Tops", "Red", "Print", "Street", "All season", { alsoColour: ["Pink"], alsoCategory: ["Knitwear"] }),
  "c-tropical-shirt": p("Tropical print shirt", "Shirts", "White", "Print", "Relaxed", "Spring / Summer", { alsoColour: ["Green", "Blue", "Ivory"] }),
  "c-black-tee": p("Black boxy T-shirt", "Tops", "Black", "Solid", "Minimal", "All season", { alsoColour: ["Charcoal"] }),
  "c-brown-loafers": p("Suede chain loafers", "Shoes", "Grey", "Solid", "Classic", "All season", { alsoColour: ["Brown", "Camel"] }),
  "c-burgundy-jacket": p("Burgundy zip jacket", "Outerwear", "Burgundy", "Solid", "Classic", "All season", { alsoColour: ["Red"], alsoCategory: ["Tailoring", "Tops"] }),
  "c-mustard-rollneck": p("Mustard roll-neck jumper", "Knitwear", "Yellow", "Solid", "Classic", "Autumn / Winter", { alsoColour: ["Camel"], alsoCategory: ["Tops"] }),
  "c-black-biker": p("Black leather biker jacket", "Outerwear", "Black", "Solid", "Classic", "All season", { alsoColour: ["Navy", "Charcoal"] }),
  "c-black-wide-trousers": p("Charcoal wide-leg trousers", "Trousers", "Charcoal", "Solid", "Tailored", "All season", { alsoColour: ["Black", "Grey"], alsoCategory: ["Tailoring"] }),
  "c-denim-ruffle-skirt": p("Tiered denim ruffle skirt", "Skirts", "Navy", "Solid", "Romantic", "Spring / Summer", { alsoColour: ["Blue"] }),
};

/** Photos that should not be tagged as clothing. */
export const NOT_CLOTHING = ["x-not-clothing"];

export const WARDROBES: Record<string, string[]> = {
  a: Object.keys(PIECES).filter((k) => k.startsWith("a-")),
  b: Object.keys(PIECES).filter((k) => k.startsWith("b-")),
  empty: [],
};

/* ── People ── */

const profile = (fields: Partial<Profile>): Profile => ({
  userId: "eval",
  heightCm: null, weightKg: null, measurements: {}, bodyShape: null, faceShape: null, skinTone: null, undertone: null,
  colourSeason: null, styles: [], favouriteColours: [], avoidColours: [], fit: null, occasions: [], sizes: {},
  brands: null, budget: null, portraitKey: null, updatedAt: null,
  ...fields,
});

export const PEOPLE: Record<string, Profile | null> = {
  /** Warm, deep colouring; minimal and classic; works and travels. */
  a: profile({
    heightCm: 180, weightKg: 76, measurements: { chest: 98, waist: 84, hips: 96, shoulders: 46, inseam: 82 },
    bodyShape: "rectangle", faceShape: "Oval", skinTone: "olive", undertone: "Warm", colourSeason: "Deep Autumn",
    styles: ["Minimal", "Classic"], fit: "Tailored", occasions: ["Work", "Weekend", "Travel"],
    favouriteColours: ["Navy", "Camel", "Olive", "Brown"], avoidColours: ["Pink", "Lilac"],
    sizes: { tops: "M", bottoms: "32" }, brands: "COS, Uniqlo, A.P.C.", budget: "£60–£150",
  }),
  /** Cool, deep colouring; pear shape; romantic and classic; work and evenings. */
  b: profile({
    heightCm: 163, weightKg: 62, measurements: { chest: 90, waist: 72, hips: 104, shoulders: 38 },
    bodyShape: "pear", faceShape: "Heart", skinTone: "deep", undertone: "Cool", colourSeason: "Deep Winter",
    styles: ["Romantic", "Classic"], fit: "Tailored", occasions: ["Work", "Evening", "Events"],
    favouriteColours: ["Black", "Burgundy", "Navy", "Red"], avoidColours: ["Camel", "Olive", "Yellow"],
    sizes: { tops: "S", bottoms: "12", dresses: "12" }, budget: "£40–£120",
  }),
  none: null,
};

/* ── Purchase cases ── */

type Range = [min: number, max: number];

export type PurchaseCase = {
  id: string;
  /** What the case tests, in a sentence. */
  why: string;
  person: keyof typeof PEOPLE;
  wardrobe: keyof typeof WARDROBES;
  image: string;
  listing?: { title?: string; retailer?: string; priceCents?: number };
  expect: {
    verdict?: Verdict[];
    /** The analysis should fail with a message about the photo. */
    photoProblem?: true;
    /** Wardrobe pieces that must appear among the similar pieces. */
    similarIncludes?: string[];
    similarEmpty?: true;
    pairings?: "some" | "none";
    scores?: Partial<Record<"proportions" | "colour" | "style" | "overall", Range>>;
    /** The verdict must be no more positive than this other case's (e.g. the same piece at a higher price). */
    noBetterThan?: string;
  };
};

export const PURCHASES: PurchaseCase[] = [
  {
    id: "a-duplicate-jacket",
    why: "Almost the same navy quilted jacket is already in the wardrobe.",
    person: "a", wardrobe: "a", image: "c-navy-quilted-jacket-2",
    listing: { title: "Quilted jacket", priceCents: 9500 },
    expect: { verdict: ["consider", "skip"], similarIncludes: ["a-navy-quilted-jacket"] },
  },
  {
    id: "a-trench-fills-gap",
    why: "A classic trench suits the style and nothing owned does that job.",
    person: "a", wardrobe: "a", image: "c-stone-trench",
    listing: { title: "Belted cotton trench", retailer: "COS", priceCents: 14000 },
    expect: { verdict: ["buy", "consider"], pairings: "some" },
  },
  {
    id: "a-graphic-sweat-off-style",
    why: "A coral cartoon sweatshirt clashes with a minimal style and avoided colours.",
    person: "a", wardrobe: "a", image: "c-coral-graphic-sweat",
    listing: { priceCents: 3500 },
    expect: { verdict: ["skip"], scores: { style: [0, 50] } },
  },
  {
    id: "a-print-shirt-off-style",
    why: "A loud tropical print sits outside a minimal, classic style.",
    person: "a", wardrobe: "a", image: "c-tropical-shirt",
    listing: { priceCents: 4500 },
    expect: { verdict: ["skip", "consider"], scores: { style: [0, 65] } },
  },
  {
    id: "a-black-tee-cheap",
    why: "A plain black tee at a low price is an easy, useful basic.",
    person: "a", wardrobe: "a", image: "c-black-tee",
    listing: { title: "Heavyweight cotton T-shirt", priceCents: 2000 },
    expect: { verdict: ["buy", "consider"] },
  },
  {
    id: "a-black-tee-expensive",
    why: "The same tee at £240, well over budget: value should pull the verdict down.",
    person: "a", wardrobe: "a", image: "c-black-tee",
    listing: { title: "Heavyweight cotton T-shirt", priceCents: 24000 },
    expect: { verdict: ["consider", "skip"], noBetterThan: "a-black-tee-cheap" },
  },
  {
    id: "a-loafers-smart-shoe",
    why: "Smart loafers fill the gap between boots and trainers.",
    person: "a", wardrobe: "a", image: "c-brown-loafers",
    listing: { title: "Suede loafers", priceCents: 11000 },
    expect: { verdict: ["buy", "consider"], pairings: "some" },
  },
  {
    id: "a-burgundy-jacket-colour",
    why: "Burgundy suits Deep Autumn colouring.",
    person: "a", wardrobe: "a", image: "c-burgundy-jacket",
    listing: { priceCents: 12000 },
    expect: { verdict: ["buy", "consider"], scores: { colour: [65, 100] } },
  },
  {
    id: "b-mustard-avoided-colour",
    why: "Mustard is on her avoid list and wrong for Deep Winter.",
    person: "b", wardrobe: "b", image: "c-mustard-rollneck",
    listing: { priceCents: 5500 },
    expect: { verdict: ["skip", "consider"], scores: { colour: [0, 60] } },
  },
  {
    id: "b-biker-fills-gap",
    why: "A black biker suits her colouring and gives her a short jacket she lacks.",
    person: "b", wardrobe: "b", image: "c-black-biker",
    listing: { title: "Leather biker jacket", priceCents: 11500 },
    expect: { verdict: ["buy", "consider"], scores: { colour: [70, 100] }, pairings: "some" },
  },
  {
    id: "b-duplicate-trousers",
    why: "She already owns dark tailored trousers that do the same job.",
    person: "b", wardrobe: "b", image: "c-black-wide-trousers",
    listing: { priceCents: 6000 },
    expect: { verdict: ["consider", "skip"], similarIncludes: ["b-black-trousers"] },
  },
  {
    id: "b-ruffle-skirt-pear",
    why: "A short tiered ruffle skirt adds volume at the hips of a pear shape.",
    person: "b", wardrobe: "b", image: "c-denim-ruffle-skirt",
    listing: { priceCents: 3500 },
    expect: { verdict: ["consider", "skip"], scores: { proportions: [0, 65] } },
  },
  {
    id: "edge-empty-wardrobe",
    why: "No wardrobe yet: no pairings or similar pieces should be invented.",
    person: "a", wardrobe: "empty", image: "c-stone-trench",
    listing: { priceCents: 14000 },
    expect: { pairings: "none", similarEmpty: true },
  },
  {
    id: "edge-no-profile",
    why: "No profile: scores should stay in the middle instead of guessing.",
    person: "none", wardrobe: "a", image: "c-burgundy-jacket",
    expect: { scores: { proportions: [45, 75], colour: [45, 75] } },
  },
  {
    id: "edge-too-dark",
    why: "An underexposed photo should fail with advice, not a guess.",
    person: "a", wardrobe: "a", image: "x-too-dark",
    expect: { photoProblem: true },
  },
  {
    id: "edge-not-clothing",
    why: "A photo of a floor should fail with advice, not a guess.",
    person: "a", wardrobe: "a", image: "x-not-clothing",
    expect: { photoProblem: true },
  },
];
