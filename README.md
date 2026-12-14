# Atelier

A personal fashion platform: profile, digital wardrobe, purchase analysis, virtual try-on and stylist consultations.
This is the **framework**: every screen, data model and workflow is real; the AI layer is an interface with a
sample provider, ready for real models.

## Run

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

Add `ANTHROPIC_API_KEY` and `FASHN_API_KEY` to `.env.local` to turn on the real models.

The SQLite database (`data/`) migrates and seeds stylists on first request. Uploads go to `storage/`.

## Stack

Next.js 15 (App Router, server actions) · React 19 · TypeScript · Tailwind v4 · Drizzle ORM + SQLite · Zod ·
Anthropic SDK · Transformers.js · sharp

## Layout

```
src/
  app/
    (auth)/            sign-in, sign-up
    (app)/profile      1 · fashion profile (body, face & colouring, style, sizes, portrait)
    (app)/wardrobe     3 · digital wardrobe (bulk upload, tagging, filters)
    (app)/consider     2 + 4 · fit analysis and purchase intelligence → Buy / Consider / Skip
    (app)/try-on       5 · virtual try-on jobs
    (app)/stylists     6 · directory, profiles, availability and booking
    (app)/consultations  bookings, checkout, cancel/refund
    room/[id]          video consultation room
    api/files/[...key] owner-only image serving
  server/
    ai/                ← AI contracts (types.ts), Claude, FASHN, CLIP, sample providers
    pipelines.ts       runs AI jobs, persists results/status
    payments/          payment provider contract (mock; Stripe goes here)
    video/             video provider contract (mock; Daily/LiveKit/Twilio goes here)
    storage/           storage driver (local disk; S3/R2 goes here)
    db/                schema, migrations runner, seed
    actions/           server actions per feature
  lib/options.ts       shared vocabularies (body shapes, palette, categories…)
```

## AI

| Feature | Provider | Key |
| --- | --- | --- |
| Wardrobe tagging (type, colour, pattern, style, season) | Claude (vision, structured output) | `ANTHROPIC_API_KEY` |
| Fit analysis (proportions, colour, style) | Claude | `ANTHROPIC_API_KEY` |
| Purchase verdict, pairings, duplicates | Claude, fed a wardrobe shortlist chosen by image embeddings | `ANTHROPIC_API_KEY` |
| Image similarity | CLIP, run locally with Transformers.js | none (model downloads from Hugging Face on first use) |
| Virtual try-on | FASHN `tryon-max` | `FASHN_API_KEY` |

Providers are picked automatically from the keys in `.env.local`. With no keys, analysis shows clearly labelled
sample output and try-ons are saved until a key is added. Force a choice with `AI_PROVIDER`, `TRYON_PROVIDER`
and `EMBEDDINGS_PROVIDER` (see `.env.example`).

**How a purchase is judged:** the candidate photo is embedded, the wardrobe is ranked by visual similarity, and the
6 closest pieces plus a spread across other categories (up to 20) are sent to Claude with thumbnails, along with
the title, retailer and price if given. Claude first scores fit against the profile, then returns the verdict,
weighing fit, what the piece adds to the wardrobe, and value for money. If the photo is too unclear to judge, the
analysis fails with the model's explanation instead of guessing. The prompts live in
`src/server/ai/providers/claude.ts`. Test prompt changes with `npm run eval`, which runs a set of
garment photos with expected verdicts (see `evals/README.md`). Wardrobe pieces are referenced as `W1`, `W2`…
so the model can't invent ids, and every answer is validated against a Zod schema.

**Background jobs:** tagging, analysis and try-on run after the request returns (`after()` in
`src/server/pipelines.ts`), and pages refresh until they finish. A job cut off by a server restart is marked
failed (try-ons resume polling). For several server instances, move the pipelines to a queue worker; the
status columns already support it.

**Adding a provider:** implement `AnalysisProvider`, `TryOnProvider` or `Embedder` from
`src/server/ai/types.ts` and register it in `src/server/ai/index.ts`.

**Cost notes:** each considered piece makes two Claude calls: fit at `medium` effort and the verdict at `high`.
Tagging uses `low`. Measure on your own photos before raising or lowering these. Try-on uses FASHN credits per image. CLIP runs on your server; `onnxruntime-node` adds about 550 MB
to `node_modules`.

## Schema changes

Edit `src/server/db/schema.ts`, then `npm run db:generate`. Migrations apply automatically on start.
