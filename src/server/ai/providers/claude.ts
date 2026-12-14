import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORIES, PALETTE, PATTERNS, SEASONS, STYLES } from "@/lib/options";
import { imageInput } from "@/server/storage";
import { toBase64Jpeg } from "../images";
import { describeProfile } from "../profile-text";
import {
  AiError,
  type AnalysisProvider,
  type GarmentFitReport,
  type PurchaseReport,
} from "../types";

/**
 * Claude, via the Anthropic API, for tagging, fit analysis and purchase
 * verdicts. Reads ANTHROPIC_API_KEY. Every call uses structured outputs, so
 * the response is validated against a Zod schema before the app sees it.
 */
const MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

type Effort = "low" | "medium" | "high";

const imageBlock = (data: string) => ({
  type: "image" as const,
  source: { type: "base64" as const, media_type: "image/jpeg" as const, data },
});

/** One structured call. Throws AiError on a refusal or an unparseable answer. */
async function ask<S extends z.ZodType>(opts: {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  schema: S;
  effort: Effort;
}): Promise<z.infer<S>> {
  const response = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // If a safety classifier declines, the API retries on a fallback model inside the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: opts.system,
    output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
    messages: [{ role: "user", content: opts.content }],
  });
  if (response.stop_reason === "refusal") {
    throw new AiError("The model declined to analyse this image. Try a clearer photo of the garment on its own.");
  }
  if (response.stop_reason === "max_tokens" || response.parsed_output == null) {
    throw new AiError("The analysis came back incomplete. Please run it again.");
  }
  return response.parsed_output as z.infer<S>;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.round(Math.min(hi, Math.max(lo, n)));
const enumOf = <T extends readonly string[]>(values: T) => z.enum(values as unknown as [string, ...string[]]);

const STYLIST_VOICE = `You are a senior personal stylist. You are direct, specific and kind. You judge clothes by proportion, colour and how they fit the life the person leads, never by trend alone. You write in plain British English, short sentences, no hype, no emoji. You only describe what you can see in the photos and what the profile states; when the photo or profile doesn't tell you something, you say so instead of guessing.`;

/* ── 3 · Categorisation ── */

const TagsSchema = z.object({
  is_garment: z.boolean().describe("False if the photo does not show a single clothing item, shoe, bag or accessory."),
  name: z.string().describe("Short descriptive name, 2–5 words, e.g. 'Navy wool overcoat'."),
  category: enumOf(CATEGORIES),
  colour: enumOf(PALETTE.map((c) => c.name)).describe("The dominant colour, from the fixed palette."),
  pattern: enumOf(PATTERNS),
  style: enumOf(STYLES),
  season: enumOf(SEASONS),
  confidence: z.number().describe("0 to 1: how sure you are of the category and colour."),
});

/* ── 2 · Fit analysis ── */

const Dimension = z.object({
  score: z.number().describe("0–100"),
  summary: z.string().describe("One sentence explaining the score."),
});

const FitSchema = z.object({
  proportions: Dimension.describe("How the cut, length and volume work with this body's measurements and shape."),
  colour: Dimension.describe("How the colour works with this skin tone, undertone and colour season."),
  style: Dimension.describe("How well it matches the stated style, fit preference and occasions."),
  overall: z.number().describe("0–100, your overall judgement, not a plain average."),
  reasoning: z.array(z.string()).describe("3–4 specific observations that justify the scores."),
  stylingNotes: z.array(z.string()).describe("1–3 short, practical styling tips for this person."),
});

/* ── 4 · Purchase intelligence ── */

const PurchaseSchema = z.object({
  verdict: z.enum(["buy", "consider", "skip"]),
  headline: z.string().describe("One sentence, max 14 words, that sums up the decision."),
  reasoning: z.array(z.string()).describe("3–4 reasons for the verdict, most important first."),
  pairings: z
    .array(z.object({ ref: z.string().describe("Wardrobe reference like W3."), note: z.string().describe("Max 10 words: the outfit it makes.") }))
    .describe("Up to 6 wardrobe pieces it would genuinely be worn with. Empty if none."),
  similar: z
    .array(z.object({ ref: z.string(), likeness: z.number().describe("0–100: how close a substitute it is."), note: z.string().describe("Max 12 words.") }))
    .describe("Wardrobe pieces that do the same job (near-duplicates). Empty if none."),
  addsValue: z.object({ score: z.number().describe("0–100"), summary: z.string().describe("One sentence on the gap it fills, or why it doesn't.") }),
  newOutfitCount: z.number().describe("Realistic number of distinct new outfits it unlocks with this wardrobe."),
});

export const claudeProvider: AnalysisProvider = {
  name: "claude",
  isSample: false,

  async categorizeGarment(image) {
    const t = await ask({
      system: `You catalogue clothing for a digital wardrobe. Look at the photo and tag the single main piece in it, choosing only from the allowed values.`,
      content: [imageBlock(await toBase64Jpeg(image, 768)), { type: "text", text: "Tag this piece." }],
      schema: TagsSchema,
      effort: "low",
    });
    if (!t.is_garment) {
      return { status: "pending", message: "This photo doesn't look like a single piece of clothing. Tag it yourself, or upload a clearer photo." };
    }
    return {
      status: "complete",
      data: { name: t.name, category: t.category, colour: t.colour, pattern: t.pattern, style: t.style, season: t.season, confidence: Math.min(1, Math.max(0, t.confidence)) },
    };
  },

  async analyzeGarmentFit({ image, profile }) {
    const r = await ask({
      system: `${STYLIST_VOICE}

Your task: judge whether the garment in the photo would suit this specific person, on three dimensions.
Scoring guide: 85–100 excellent, 70–84 good, 55–69 workable with care, below 55 works against them.
If the profile is missing information a dimension depends on, score that dimension 60 and say which detail is missing.`,
      content: [
        imageBlock(await toBase64Jpeg(image)),
        { type: "text", text: `The person's profile:\n${describeProfile(profile)}\n\nJudge this garment for them.` },
      ],
      schema: FitSchema,
      effort: "high",
    });
    const dim = (d: { score: number; summary: string }) => ({ score: clamp(d.score), summary: d.summary });
    const data: GarmentFitReport = {
      proportions: dim(r.proportions),
      colour: dim(r.colour),
      style: dim(r.style),
      overall: clamp(r.overall),
      reasoning: r.reasoning.slice(0, 5),
      stylingNotes: r.stylingNotes.slice(0, 3),
    };
    return { status: "complete", data };
  },

  async evaluatePurchase({ image, profile, candidates, wardrobeSize, fit }) {
    // Short references (W1, W2…) instead of database ids, so the model can't invent an id.
    const refs = new Map(candidates.map((c, i) => [`W${i + 1}`, c]));
    const thumbs = await Promise.all(candidates.map((c) => toBase64Jpeg(imageInput(c.item.imageKey), 384)));

    const content: Anthropic.Beta.BetaContentBlockParam[] = [
      { type: "text", text: "THE CANDIDATE PURCHASE:" },
      imageBlock(await toBase64Jpeg(image)),
      { type: "text", text: `THE PERSON:\n${describeProfile(profile)}` },
    ];
    if (fit) {
      content.push({ type: "text", text: `FIT ANALYSIS ALREADY DONE (scores out of 100): proportions ${fit.proportions.score}, colour ${fit.colour.score}, style ${fit.style.score}, overall ${fit.overall}. ${fit.reasoning.join(" ")}` });
    }
    if (candidates.length) {
      const shown = candidates.length === wardrobeSize ? `All ${wardrobeSize} pieces follow` : `${wardrobeSize} pieces in total; the ${candidates.length} most relevant follow`;
      const simNote = candidates.some((c) => c.similarity != null)
        ? ` "image similarity" is a 0–1 visual similarity to the candidate from image embeddings; above about 0.85 usually means a near-duplicate.`
        : "";
      content.push({ type: "text", text: `THEIR WARDROBE: ${shown}, each labelled with a reference.${simNote}` });
      [...refs.entries()].forEach(([ref, c], i) => {
        const w = c.item;
        const tags = [w.name, w.category, w.colour, w.pattern, w.style, w.season].filter(Boolean).join(" · ") || "untagged";
        const sim = c.similarity != null ? ` · image similarity ${c.similarity.toFixed(2)}` : "";
        content.push({ type: "text", text: `${ref}: ${tags}${sim}` }, imageBlock(thumbs[i]));
      });
    } else {
      content.push({ type: "text", text: "THEIR WARDROBE: empty. Judge on fit alone, return no pairings or similar pieces, and say that adding wardrobe photos would sharpen the verdict." });
    }
    content.push({
      type: "text",
      text: `Decide whether they should buy it.
- buy: suits them AND fills a real gap or unlocks several new outfits.
- consider: suits them but overlaps with what they own, or is only a marginal addition. Say what would tip it.
- skip: works against their body or colouring, or a piece they own already does the same job.
Only reference wardrobe pieces by the labels given.`,
    });

    const r = await ask({ system: STYLIST_VOICE, content, schema: PurchaseSchema, effort: "high" });

    const data: PurchaseReport = {
      verdict: r.verdict,
      headline: r.headline,
      reasoning: r.reasoning.slice(0, 5),
      pairings: r.pairings.filter((p) => refs.has(p.ref)).slice(0, 6).map((p) => ({ itemId: refs.get(p.ref)!.item.id, note: p.note })),
      similar: r.similar
        .filter((s) => refs.has(s.ref))
        .map((s) => {
          const c = refs.get(s.ref)!;
          // Prefer the measured image similarity; fall back to the model's estimate.
          return { itemId: c.item.id, similarity: c.similarity ?? clamp(s.likeness) / 100, note: s.note };
        }),
      addsValue: { score: clamp(r.addsValue.score), summary: r.addsValue.summary },
      newOutfitCount: Math.max(0, Math.round(r.newOutfitCount)),
    };
    return { status: "complete", data };
  },
};

