import type { Profile } from "@/server/db/schema";

/** Plain-language summary of a profile, for prompts. Only includes what the user filled in. */
export function describeProfile(p: Profile | null): string {
  if (!p) return "The user has not filled in a profile yet.";
  const lines: string[] = [];
  const m = p.measurements ?? {};
  const body = [
    p.heightCm && `height ${p.heightCm} cm`,
    p.weightKg && `weight ${p.weightKg} kg`,
    m.chest && `chest/bust ${m.chest} cm`,
    m.waist && `waist ${m.waist} cm`,
    m.hips && `hips ${m.hips} cm`,
    m.shoulders && `shoulders ${m.shoulders} cm`,
    m.inseam && `inseam ${m.inseam} cm`,
  ].filter(Boolean);
  if (body.length) lines.push(`Body: ${body.join(", ")}.`);
  if (p.bodyShape) lines.push(`Body shape: ${p.bodyShape}.`);
  if (p.faceShape) lines.push(`Face shape: ${p.faceShape}.`);
  const colouring = [p.skinTone && `${p.skinTone} skin`, p.undertone && `${p.undertone.toLowerCase()} undertone`, p.colourSeason && `colour season ${p.colourSeason}`].filter(Boolean);
  if (colouring.length) lines.push(`Colouring: ${colouring.join(", ")}.`);
  if (p.styles?.length) lines.push(`Style: ${p.styles.join(", ")}.`);
  if (p.fit) lines.push(`Preferred fit: ${p.fit}.`);
  if (p.occasions?.length) lines.push(`Dresses for: ${p.occasions.join(", ")}.`);
  if (p.favouriteColours?.length) lines.push(`Loves wearing: ${p.favouriteColours.join(", ")}.`);
  if (p.avoidColours?.length) lines.push(`Avoids: ${p.avoidColours.join(", ")}.`);
  const sizes = Object.entries(p.sizes ?? {}).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`);
  if (sizes.length) lines.push(`Sizes: ${sizes.join(", ")}.`);
  if (p.brands) lines.push(`Brands worn: ${p.brands}.`);
  if (p.budget) lines.push(`Typical spend per piece: ${p.budget}.`);
  return lines.length ? lines.join("\n") : "The user has not filled in a profile yet.";
}
