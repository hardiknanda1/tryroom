# Prompt evals

A small test set for the analysis prompts in `src/server/ai/providers/claude.ts`. Run it before and after
changing a prompt, the model or the effort settings, and compare.

```bash
npm run eval
```

It reads `ANTHROPIC_API_KEY` from `.env.local`. A full run is about 37 tagging calls and 16 fit-and-verdict
pairs, so roughly 70 Claude calls. Useful options:

| Option | Does |
|---|---|
| `--only tagging` / `--only purchase` | Run one half |
| `--case duplicate` | Only cases whose id contains the text |
| `--repeat 3` | Run each purchase case 3 times and show how often the verdict changes |
| `--no-embeddings` | Skip CLIP image similarity (on by default, as in the app) |
| `--concurrency 2` | Fewer calls at once, if you hit rate limits |

Results go to `evals/results/` (not committed): a `.json` with every raw answer and a `.md` report with the
full text of each verdict and fit analysis, so you can judge the writing as well as the checks.

## What is tested

**Tagging**: every photo in the set is auto-tagged and checked for category and colour, with a few accepted
alternatives where the photo is honestly ambiguous (a pale shirt can read as blue, green or white). A photo of a
floor must not be tagged as clothing.

**Purchase verdicts**: 16 cases across two people with different wardrobes, run as the app runs them (fit
analysis, then the verdict):

- Duplicates: a near-identical jacket and near-identical trousers should be caught as similar and not get *buy*.
- Gaps: a trench, a biker jacket and loafers that fill real gaps should get *buy* or *consider*, with pairings.
- Colour and shape: mustard on a cool Deep Winter, burgundy on a warm Deep Autumn, a ruffled mini on a pear shape.
- Style: a cartoon sweatshirt and a tropical print for someone minimal and classic.
- Value: the same black tee at £20 and at £240; the dearer one must never get a better verdict.
- Edge cases: an empty wardrobe (no invented pairings), no profile (scores stay mid-range), a photo that is too
  dark, and a photo with no clothing (both must fail with advice instead of a guess).

The expected verdicts are a stylist's judgement, not ground truth. Where two answers are defensible, both are
accepted. If you or a stylist disagree with one, change it in `cases.ts`.

## Reading the results

- Look at the failures first, then read the report for those cases. A failure can mean the prompt is wrong, or
  that the expectation is.
- Verdicts vary a little between runs. Use `--repeat 3` before deciding a change helped or hurt.
- Checks only cover what can be checked automatically. Read a few full answers each time for tone,
  specificity and anything made up.

## Adding cases

Put a photo in `images/` (note its source and licence in `images/SOURCES.md`), describe the piece in
`PIECES`, and add a case to `PURCHASES` in `cases.ts`. The best cases come from real results that looked wrong.
Add those as soon as you see them, so a later prompt change can't quietly bring the problem back.

The photos are from the CC0 [clothing-dataset-small](https://github.com/alexeygrigorev/clothing-dataset-small).
They are flat-lay and hanger shots taken at home, which is close to what users will upload.
