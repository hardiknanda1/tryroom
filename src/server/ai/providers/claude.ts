import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORIES, PALETTE, PATTERNS, SEASONS, STYLES } from "@/lib/options";
import { imageInput } from "@/server/storage";
import { toBase64Jpeg } from "../images";
import { money } from "@/lib/format";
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

/**
 * Shared context for the fit and purchase calls. Everything these calls write
 * is shown to the person on the result page, so it is addressed to them.
 */
const STYLIST = `You are the stylist inside Atelier, a personal styling app. The person has saved a profile of their body, colouring and taste, and has uploaded a photo of a piece they are thinking about. What you write appears on their result page as it is, so speak to them as "you".

Be direct, specific and kind, the way a senior stylist who knows them would be. Judge by proportion, colour and how the piece fits the life they lead, not by trend. Write in plain British English, in short sentences, without hype, flattery or emoji. Ground each point in something visible in the photos or stated in the profile. When neither settles a question, say what is missing rather than assuming it, so they know what to add.`;

/* ── 3 · Categorisation ── */

const TAGGER = `You tag photos for a digital wardrobe; the tags fill in a form the person can correct later. Tag the main piece in the photo: the piece the photo is clearly about if it is being worn, or the most prominent piece in a flat lay. Pick the closest value from each list even when none is exact, and use confidence to say how sure you are of the category and colour. The colour is the piece's dominant colour as it would look in daylight, setting aside the background and any colour cast from the lighting.`;

const TagsSchema = z.object({
  is_garment: z.boolean().describe("False only when the photo shows no clothing, shoes, bag or accessory at all."),
  name: z.string().describe("A short name, the way a shop would list it, 2–5 words, e.g. 'Navy wool overcoat'."),
  category: enumOf(CATEGORIES),
  colour: enumOf(PALETTE.map((c) => c.name)).describe("The dominant colour, from the fixed palette."),
  pattern: enumOf(PATTERNS),
  style: enumOf(STYLES),
  season: enumOf(SEASONS),
  confidence: z.number().describe("0 to 1: how sure you are of the category and colour."),
});

/* ── 2 · Fit analysis ── */

const FIT_TASK = `Judge how well this garment would work on them, on three dimensions: proportions (its cut, length and volume against their measurements and body shape), colour (against their skin tone, undertone and colour season) and style (against their stated style, preferred fit and the occasions they dress for).

The scores are shown out of 100 and compared across every piece they check, so keep them calibrated: 85 and above flatters them unusually well, 70–84 is a good choice, 55–69 works with the right styling, and below 55 works against them. Most pieces land between 55 and 84; go beyond that when the evidence is clear. The overall score is your judgement of the whole, so one serious weakness can pull it below the average of the three.

When a dimension depends on profile details they have not given, score it around 60 on general principles and say which detail would sharpen it.`;

const Dimension = z.object({
  score: z.number().describe("0–100"),
  summary: z.string().describe("One sentence on why it scores this, specific to them."),
});

const FitSchema = z.object({
  photoProblem: z
    .string()
    .nullable()
    .describe("Null when the photo is clear enough to judge. Otherwise one sentence telling them what is wrong with the photo (no garment, several pieces with no main one, too dark or cropped to see cut and colour); the other fields are then ignored."),
  proportions: Dimension,
  colour: Dimension,
  style: Dimension,
  overall: z.number().describe("0–100"),
  observations: z.array(z.string()).describe("3–4 specific observations about this piece on them, each one sentence, most important first."),
  stylingNotes: z.array(z.string()).describe("1–3 practical tips for wearing it well: what to wear it with, how to wear it, or an alteration that would help."),
});

/* ── 4 · Purchase intelligence ── */

const PURCHASE_TASK = `Decide whether they should buy it. Weigh three things: whether it suits them (the fit analysis, or your own read of the photo if there is none), whether it earns a place in this wardrobe (what it goes with, what gap it fills, what it repeats), and whether it is worth the money to them (the price against their usual spend and how often they would reach for it).

- buy: it suits them and earns its place, filling a real gap or making several new outfits, at a price that makes sense.
- consider: a reasonable piece with a catch, such as overlap with something they own, a narrow use or a price above what it gives back. Say what would tip it either way.
- skip: it works against their body or colouring, or something they already own does the same job as well.

Owning something similar is not on its own a reason to skip: if this piece is clearly better than the one they have, or would sensibly replace a worn one, say so.

Pairings are the pieces they would actually wear it with in a finished outfit, strongest first. Similar pieces are the ones that would do the same job in their wardrobe. The outfit count is a realistic number of distinct outfits it adds with what they own, not every possible combination. Refer to wardrobe pieces only by the labels shown (W1, W2…).`;

const PurchaseSchema = z.object({
  verdict: z.enum(["buy", "consider", "skip"]),
  headline: z.string().describe("The decision in one sentence, set in large type at the top of the page: about 12 words at most."),
  why: z.array(z.string()).describe("3–4 points behind the verdict, each one sentence, most important first."),
  pairings: z
    .array(z.object({ ref: z.string().describe("Wardrobe label, e.g. W3."), note: z.string().describe("The outfit it makes, in about 10 words.") }))
    .describe("Up to 6 wardrobe pieces it would be worn with. Empty if none."),
  similar: z
    .array(z.object({ ref: z.string().describe("Wardrobe label, e.g. W3."), likeness: z.number().describe("0–100: how fully it could stand in for the new piece."), note: z.string().describe("How they differ or overlap, in about 12 words.") }))
    .describe("Wardrobe pieces that do the same job. Empty if none."),
  addsValue: z.object({ score: z.number().describe("0–100: how much it adds to this wardrobe for the money."), summary: z.string().describe("One sentence on the gap it fills, or why it doesn't.") }),
  newOutfitCount: z.number().describe("Realistic number of distinct new outfits it makes with this wardrobe."),
});

export const claudeProvider: AnalysisProvider = {
  name: "claude",
  isSample: false,

  async categorizeGarment(image) {
    const t = await ask({
      system: TAGGER,
      content: [imageBlock(await toBase64Jpeg(image, 768)), { type: "text", text: "Tag the main piece in this photo." }],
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
      system: STYLIST,
      content: [
        imageBlock(await toBase64Jpeg(image)),
        { type: "text", text: `Their profile:\n${describeProfile(profile)}\n\n${FIT_TASK}` },
      ],
      schema: FitSchema,
      effort: "medium",
    });
    if (r.photoProblem) throw new AiError(r.photoProblem);
    const dim = (d: { score: number; summary: string }) => ({ score: clamp(d.score), summary: d.summary });
    const data: GarmentFitReport = {
      proportions: dim(r.proportions),
      colour: dim(r.colour),
      style: dim(r.style),
      overall: clamp(r.overall),
      reasoning: r.observations.slice(0, 5),
      stylingNotes: r.stylingNotes.slice(0, 3),
    };
    return { status: "complete", data };
  },

  async evaluatePurchase({ image, profile, candidates, wardrobeSize, fit, listing }) {
    // Short labels (W1, W2…) instead of database ids, so the model can't invent an id.
    const refs = new Map(candidates.map((c, i) => [`W${i + 1}`, c]));
    const thumbs = await Promise.all(candidates.map((c) => toBase64Jpeg(imageInput(c.item.imageKey), 384)));

    const about = [
      listing?.title,
      listing?.retailer && `from ${listing.retailer}`,
      listing?.priceCents != null ? `priced at ${money(listing.priceCents)}` : "no price given",
    ].filter(Boolean).join(", ");

    const content: Anthropic.Beta.BetaContentBlockParam[] = [
      { type: "text", text: `The piece they are considering (${about}):` },
      imageBlock(await toBase64Jpeg(image)),
      { type: "text", text: `Their profile:\n${describeProfile(profile)}` },
    ];
    if (fit) {
      content.push({
        type: "text",
        text: `The fit analysis already shown to them (out of 100): proportions ${fit.proportions.score}, colour ${fit.colour.score}, style ${fit.style.score}, overall ${fit.overall}.\n${fit.reasoning.join("\n")}`,
      });
    }
    if (candidates.length) {
      const shown =
        candidates.length === wardrobeSize
          ? `all ${wardrobeSize} pieces`
          : `${wardrobeSize} pieces; these are the ${candidates.length} most related to this one, and the rest are less relevant`;
      const simNote = candidates.some((c) => c.similarity != null)
        ? ` "Image similarity" is a 0–1 visual match to the new piece from image embeddings; above about 0.85 usually means a near-duplicate, but check the photos, since similar shapes in different colours can score high.`
        : "";
      content.push({ type: "text", text: `Their wardrobe has ${shown}, each with a label.${simNote}` });
      [...refs.entries()].forEach(([ref, c], i) => {
        const w = c.item;
        const tags = [w.name, w.category, w.colour, w.pattern, w.style, w.season].filter(Boolean).join(" · ") || "untagged";
        const sim = c.similarity != null ? ` · image similarity ${c.similarity.toFixed(2)}` : "";
        content.push({ type: "text", text: `${ref}: ${tags}${sim}` }, imageBlock(thumbs[i]));
      });
    } else {
      content.push({
        type: "text",
        text: "Their wardrobe is empty so far. Judge on fit and value alone, leave pairings and similar pieces empty, and mention that adding their clothes would make the verdict sharper.",
      });
    }
    content.push({ type: "text", text: PURCHASE_TASK });

    const r = await ask({ system: STYLIST, content, schema: PurchaseSchema, effort: "high" });

    const data: PurchaseReport = {
      verdict: r.verdict,
      headline: r.headline,
      reasoning: r.why.slice(0, 5),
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

