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

The SQLite database (`data/`) migrates and seeds stylists on first request. Uploads go to `storage/`.

## Stack

Next.js 15 (App Router, server actions) · React 19 · TypeScript · Tailwind v4 · Drizzle ORM + SQLite · Zod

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
    ai/                ← AI contract (types.ts) + providers (mock, none)
    pipelines.ts       runs AI jobs, persists results/status
    payments/          payment provider contract (mock; Stripe goes here)
    video/             video provider contract (mock; Daily/LiveKit/Twilio goes here)
    storage/           storage driver (local disk; S3/R2 goes here)
    db/                schema, migrations runner, seed
    actions/           server actions per feature
  lib/options.ts       shared vocabularies (body shapes, palette, categories…)
```

## Plugging in AI

Implement `AiProvider` from `src/server/ai/types.ts`:

| Method | Feature |
| --- | --- |
| `categorizeGarment` | Auto-tag wardrobe uploads (type, colour, pattern, style) |
| `analyzeGarmentFit` | Fit vs body proportions, skin tone, personal style |
| `evaluatePurchase` | Pairings, duplicates, value, verdict |
| `virtualTryOn` | Render the garment on the user's portrait |

Register it in `src/server/ai/index.ts` and set `AI_PROVIDER`. Any method can return `{ status: "pending" }`;
jobs keep a `status` column, so moving the pipeline to a background queue needs no schema change.

`AI_PROVIDER=mock` (default) returns illustrative results so the UI can be reviewed; they are labelled as previews.
`AI_PROVIDER=none` leaves every job pending.

## Schema changes

Edit `src/server/db/schema.ts`, then `npm run db:generate`. Migrations apply automatically on start.
