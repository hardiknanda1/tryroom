/** Shared vocabularies. The AI layer should emit values from these lists. */

export const BODY_SHAPES = [
  { value: "hourglass", label: "Hourglass", hint: "Shoulders and hips balanced, defined waist" },
  { value: "pear", label: "Pear", hint: "Hips wider than shoulders" },
  { value: "inverted-triangle", label: "Inverted triangle", hint: "Shoulders wider than hips" },
  { value: "rectangle", label: "Rectangle", hint: "Shoulders, waist and hips similar" },
  { value: "apple", label: "Apple", hint: "Fuller through the midsection" },
  { value: "trapezoid", label: "Trapezoid", hint: "Broad chest, narrower waist and hips" },
] as const;

export const FACE_SHAPES = ["Oval", "Round", "Square", "Heart", "Oblong", "Diamond"] as const;

export const SKIN_TONES = [
  { value: "porcelain", label: "Porcelain", swatch: "#F3DCCB" },
  { value: "fair", label: "Fair", swatch: "#EACBAF" },
  { value: "light", label: "Light", swatch: "#DDB592" },
  { value: "medium", label: "Medium", swatch: "#C69472" },
  { value: "olive", label: "Olive", swatch: "#B08A5E" },
  { value: "tan", label: "Tan", swatch: "#9A6B47" },
  { value: "deep", label: "Deep", swatch: "#6E4A33" },
  { value: "rich", label: "Rich", swatch: "#4A3024" },
] as const;

export const UNDERTONES = ["Warm", "Cool", "Neutral", "Olive"] as const;

export const COLOUR_SEASONS = [
  "Light Spring", "Warm Spring", "Clear Spring",
  "Light Summer", "Cool Summer", "Soft Summer",
  "Soft Autumn", "Warm Autumn", "Deep Autumn",
  "Deep Winter", "Cool Winter", "Clear Winter",
] as const;

export const STYLES = [
  "Minimal", "Classic", "Tailored", "Relaxed", "Romantic", "Street",
  "Avant-garde", "Bohemian", "Preppy", "Sporty", "Vintage", "Utility",
] as const;

export const FITS = ["Close", "Tailored", "Relaxed", "Oversized"] as const;

export const OCCASIONS = ["Work", "Weekend", "Evening", "Travel", "Events", "Active"] as const;

export const PALETTE = [
  { name: "Black", hex: "#141414" },
  { name: "Charcoal", hex: "#3A3A3A" },
  { name: "Grey", hex: "#9A9A96" },
  { name: "White", hex: "#F7F5F0" },
  { name: "Ivory", hex: "#EFE7D6" },
  { name: "Camel", hex: "#B88A5A" },
  { name: "Brown", hex: "#5C4033" },
  { name: "Navy", hex: "#1F2A44" },
  { name: "Blue", hex: "#4A6FA5" },
  { name: "Green", hex: "#4E6B4A" },
  { name: "Olive", hex: "#6B6B3A" },
  { name: "Burgundy", hex: "#6B1F2A" },
  { name: "Red", hex: "#B3302C" },
  { name: "Pink", hex: "#E2A7A7" },
  { name: "Lilac", hex: "#B7A6C9" },
  { name: "Yellow", hex: "#E3C35A" },
] as const;

export const colourHex = (name?: string | null) =>
  PALETTE.find((c) => c.name.toLowerCase() === name?.toLowerCase())?.hex ?? "#C8C2B8";

export const CATEGORIES = [
  "Tops", "Shirts", "Knitwear", "Trousers", "Jeans", "Skirts", "Dresses",
  "Outerwear", "Tailoring", "Shoes", "Bags", "Accessories",
] as const;

export const PATTERNS = ["Solid", "Stripe", "Check", "Floral", "Print", "Texture"] as const;
export const SEASONS = ["All season", "Spring / Summer", "Autumn / Winter"] as const;
