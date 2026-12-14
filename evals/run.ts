/**
 * Runs the analysis prompts against the test set in ./cases.ts and reports
 * which expectations held. Calls the real provider, so it needs
 * ANTHROPIC_API_KEY (and costs API credits: about 50 calls per full run).
 *
 *   npm run eval                          everything
 *   npm run eval -- --only purchase       or: tagging
 *   npm run eval -- --case duplicate      cases whose id contains "duplicate"
 *   npm run eval -- --repeat 3            run each purchase case 3 times to see how stable verdicts are
 *   npm run eval -- --no-embeddings       skip CLIP image similarity
 *   npm run eval -- --concurrency 2
 *
 * Writes evals/results/<time>.json (raw output) and .md (readable report).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { NOT_CLOTHING, PEOPLE, PIECES, PURCHASES, WARDROBES, type PurchaseCase, type Verdict } from "./cases";

const HERE = __dirname;
// The storage driver reads STORAGE_DIR when it loads, so set it before importing the app.
process.env.STORAGE_DIR = path.join(HERE, "images");

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const ONLY = opt("only");
const CASE = opt("case");
const REPEAT = Math.max(1, Number(opt("repeat") ?? 1));
const CONCURRENCY = Math.max(1, Number(opt("concurrency") ?? 3));

type Outcome = { id: string; kind: "tagging" | "purchase"; run: number; pass: boolean; failures: string[]; summary: string; ms: number; output?: unknown; error?: string };

const RANK: Record<Verdict, number> = { skip: 0, consider: 1, buy: 2 };
const inRange = (n: number, [lo, hi]: [number, number]) => n >= lo && n <= hi;

async function pool<T>(items: T[], n: number, fn: (t: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => {
    while (queue.length) await fn(queue.shift()!);
  }));
}

async function main() {
  const { getAnalysisProvider, getEmbedder, AiError } = await import("@/server/ai");
  const { imageInput } = await import("@/server/storage");
  type WardrobeItem = import("@/server/db/schema").WardrobeItem;

  const ai = getAnalysisProvider();
  if (ai.isSample) {
    console.warn(`\nProvider "${ai.name}" returns sample output, so these results say nothing about the prompts. Set ANTHROPIC_API_KEY to run the real thing.\n`);
  }
  console.log(`Provider: ${ai.name}${process.env.CLAUDE_MODEL ? ` (${process.env.CLAUDE_MODEL})` : ""}`);

  const img = (name: string) => imageInput(`${name}.jpg`);

  // Image similarity, as the app computes it. Optional: falls back to none if CLIP can't load.
  let embedder = flag("no-embeddings") ? null : getEmbedder();
  const vectors = new Map<string, number[] | null>();
  const embed = async (name: string) => {
    if (!embedder) return null;
    if (!vectors.has(name)) {
      try {
        vectors.set(name, await embedder.embed(img(name)));
      } catch (e) {
        if (embedder) console.warn(`Image similarity off (CLIP did not load: ${(e as Error).message})`);
        embedder = null;
        return null;
      }
    }
    return vectors.get(name) ?? null;
  };
  const cosine = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

  const item = (name: string): WardrobeItem => {
    const t = PIECES[name];
    return {
      id: name, userId: "eval", imageKey: `${name}.jpg`, name: t.name, category: t.category, colour: t.colour,
      pattern: t.pattern, style: t.style, season: t.season, brand: null, notes: null, aiStatus: "manual",
      aiTags: null, embedding: null, createdAt: new Date(),
    };
  };

  const outcomes: Outcome[] = [];
  const record = (o: Outcome) => {
    outcomes.push(o);
    const mark = o.pass ? "pass" : "FAIL";
    console.log(`${mark}  ${o.kind.padEnd(8)} ${o.id}${REPEAT > 1 && o.kind === "purchase" ? ` #${o.run}` : ""}  ${o.summary}${o.failures.length ? `\n        ${o.failures.join("\n        ")}` : ""}`);
  };

  /* ── Tagging ── */
  if (!ONLY || ONLY === "tagging") {
    const names = [...Object.keys(PIECES), ...NOT_CLOTHING].filter((n) => !CASE || n.includes(CASE));
    await pool(names, CONCURRENCY, async (name) => {
      const t0 = Date.now();
      const want = PIECES[name];
      try {
        const r = await ai.categorizeGarment(img(name));
        const failures: string[] = [];
        let summary: string;
        if (!want) {
          if (r.status === "complete") failures.push(`tagged as ${r.data.category}, expected "not clothing"`);
          summary = r.status === "complete" ? `${r.data.category}` : "not clothing";
        } else if (r.status !== "complete") {
          failures.push(`not tagged: ${r.message}`);
          summary = "not tagged";
        } else {
          const d = r.data;
          const cats = [want.category, ...(want.alsoCategory ?? [])];
          const cols = [want.colour, ...(want.alsoColour ?? [])];
          if (!cats.includes(d.category ?? "")) failures.push(`category ${d.category}, expected ${cats.join(" or ")}`);
          if (!cols.includes(d.colour ?? "")) failures.push(`colour ${d.colour}, expected ${cols.join(" or ")}`);
          // Solid and Texture blur into each other (a quilted jacket is either), so only distinct patterns are checked.
          if (!["Solid", "Texture"].includes(want.pattern) && d.pattern !== want.pattern && !(want.pattern === "Print" && d.pattern === "Floral")) failures.push(`pattern ${d.pattern}, expected ${want.pattern}`);
          summary = `${d.name} · ${d.category} · ${d.colour} · ${d.pattern} · conf ${d.confidence?.toFixed(2)}`;
        }
        record({ id: name, kind: "tagging", run: 1, pass: !failures.length, failures, summary, ms: Date.now() - t0, output: r });
      } catch (e) {
        record({ id: name, kind: "tagging", run: 1, pass: false, failures: [`error: ${(e as Error).message}`], summary: "error", ms: Date.now() - t0, error: (e as Error).message });
      }
    });
  }

  /* ── Purchase (fit, then verdict, as the app runs them) ── */
  if (!ONLY || ONLY === "purchase") {
    const cases = PURCHASES.filter((c) => !CASE || c.id.includes(CASE));
    const runs = cases.flatMap((c) => Array.from({ length: REPEAT }, (_, i) => ({ c, run: i + 1 })));
    const verdicts = new Map<string, Verdict>(); // `${id}#${run}` → verdict, for noBetterThan

    await pool(runs, CONCURRENCY, async ({ c, run }) => {
      const t0 = Date.now();
      const failures: string[] = [];
      const profile = PEOPLE[c.person];
      const vec = await embed(c.image);
      const candidates = await Promise.all(
        WARDROBES[c.wardrobe].map(async (name) => {
          const v = await embed(name);
          return { item: item(name), similarity: vec && v ? cosine(vec, v) : null };
        }),
      );
      candidates.sort((x, y) => (y.similarity ?? 0) - (x.similarity ?? 0));

      try {
        const fit = await ai.analyzeGarmentFit({ image: img(c.image), profile });
        const fitReport = fit.status === "complete" ? fit.data : null;
        const purchase = await ai.evaluatePurchase({
          image: img(c.image), profile, candidates, wardrobeSize: candidates.length, fit: fitReport, listing: c.listing,
        });
        const r = purchase.status === "complete" ? purchase.data : null;
        if (c.expect.photoProblem) failures.push("expected the analysis to fail on the photo, but it was judged");
        if (!r) {
          failures.push("no verdict returned");
        } else {
          verdicts.set(`${c.id}#${run}`, r.verdict);
          const e = c.expect;
          if (e.verdict && !e.verdict.includes(r.verdict)) failures.push(`verdict ${r.verdict}, expected ${e.verdict.join(" or ")}`);
          const similarIds = r.similar.map((s) => s.itemId);
          for (const want of e.similarIncludes ?? []) if (!similarIds.includes(want)) failures.push(`similar pieces miss ${want} (got ${similarIds.join(", ") || "none"})`);
          if (e.similarEmpty && similarIds.length) failures.push(`expected no similar pieces, got ${similarIds.join(", ")}`);
          if (e.pairings === "some" && !r.pairings.length) failures.push("expected pairings, got none");
          if (e.pairings === "none" && r.pairings.length) failures.push(`expected no pairings, got ${r.pairings.length}`);
        }
        if (fitReport) {
          for (const [dim, range] of Object.entries(c.expect.scores ?? {})) {
            const score = dim === "overall" ? fitReport.overall : fitReport[dim as "proportions" | "colour" | "style"].score;
            if (!inRange(score, range!)) failures.push(`${dim} score ${score}, expected ${range![0]}–${range![1]}`);
          }
        }
        const s = fitReport ? `fit ${fitReport.proportions.score}/${fitReport.colour.score}/${fitReport.style.score} → ${fitReport.overall}` : "no fit";
        const summary = r ? `${r.verdict.toUpperCase()} · ${s} · ${r.pairings.length} pairings · ${r.similar.length} similar · "${r.headline}"` : s;
        record({ id: c.id, kind: "purchase", run, pass: !failures.length, failures, summary, ms: Date.now() - t0, output: { fit: fitReport, purchase: r } });
      } catch (err) {
        const message = (err as Error).message;
        const expected = c.expect.photoProblem && err instanceof AiError;
        if (!expected) failures.push(`error: ${message}`);
        record({ id: c.id, kind: "purchase", run, pass: !failures.length, failures, summary: `failed: "${message}"`, ms: Date.now() - t0, error: message });
      }
    });

    // Relative checks, once every run is in.
    for (const c of cases.filter((c) => c.expect.noBetterThan)) {
      for (let run = 1; run <= REPEAT; run++) {
        const mine = verdicts.get(`${c.id}#${run}`);
        const other = verdicts.get(`${c.expect.noBetterThan}#${run}`);
        if (!mine || !other || RANK[mine] <= RANK[other]) continue;
        const o = outcomes.find((x) => x.id === c.id && x.run === run)!;
        o.pass = false;
        o.failures.push(`verdict ${mine} is more positive than ${c.expect.noBetterThan} (${other})`);
        console.log(`FAIL  purchase ${c.id}  ${o.failures.at(-1)}`);
      }
    }
  }

  /* ── Report ── */
  const by = (kind: Outcome["kind"]) => outcomes.filter((o) => o.kind === kind);
  const line = (kind: Outcome["kind"]) => {
    const list = by(kind);
    return list.length ? `${kind}: ${list.filter((o) => o.pass).length}/${list.length} passed` : null;
  };
  const totals = [line("tagging"), line("purchase")].filter(Boolean).join(" · ");
  console.log(`\n${totals}`);

  if (REPEAT > 1) {
    console.log("\nVerdict stability:");
    for (const c of PURCHASES.filter((c) => !CASE || c.id.includes(CASE))) {
      const counts: Record<string, number> = {};
      for (const o of outcomes.filter((o) => o.id === c.id)) {
        const v = (o.output as { purchase?: { verdict?: string } } | undefined)?.purchase?.verdict ?? "failed";
        counts[v] = (counts[v] ?? 0) + 1;
      }
      console.log(`  ${c.id.padEnd(28)} ${Object.entries(counts).map(([k, n]) => `${k} ×${n}`).join(", ")}`);
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const dir = path.join(HERE, "results");
  await fs.mkdir(dir, { recursive: true });
  const meta = { provider: ai.name, model: process.env.CLAUDE_MODEL ?? "default", embeddings: Boolean(embedder), repeat: REPEAT, at: new Date().toISOString() };
  await fs.writeFile(path.join(dir, `${stamp}.json`), JSON.stringify({ meta, outcomes }, null, 2));
  await fs.writeFile(path.join(dir, `${stamp}.md`), report(meta, totals, outcomes));
  console.log(`\nFull report: evals/results/${stamp}.md`);
}

/** A readable report with the full text of every answer, for judging the writing as well as the checks. */
function report(meta: Record<string, unknown>, totals: string, outcomes: Outcome[]) {
  const out = [`# Eval run ${meta.at}`, "", `Provider ${meta.provider} · model ${meta.model} · image similarity ${meta.embeddings ? "on" : "off"} · repeat ${meta.repeat}`, "", `**${totals}**`, ""];
  const failing = outcomes.filter((o) => !o.pass);
  if (failing.length) {
    out.push("## Failures", "");
    for (const o of failing) out.push(`- **${o.id}**${o.run > 1 ? ` #${o.run}` : ""}: ${o.failures.join("; ")}`);
    out.push("");
  }
  out.push("## Purchase answers", "");
  for (const o of outcomes.filter((o) => o.kind === "purchase")) {
    const c = PURCHASES.find((c) => c.id === o.id) as PurchaseCase;
    out.push(`### ${o.pass ? "✓" : "✗"} ${o.id}${o.run > 1 ? ` #${o.run}` : ""}`, "", `_${c.why}_ Expected: ${JSON.stringify(c.expect)}`, "");
    if (o.error) {
      out.push(`Failed with: "${o.error}"`, "");
      continue;
    }
    const { fit, purchase } = o.output as { fit: import("@/server/ai/types").GarmentFitReport | null; purchase: import("@/server/ai/types").PurchaseReport | null };
    if (purchase) {
      out.push(`**${purchase.verdict.toUpperCase()}**: ${purchase.headline}`, "", ...purchase.reasoning.map((r) => `- ${r}`), "");
      out.push(`Adds value ${purchase.addsValue.score}: ${purchase.addsValue.summary} · ≈${purchase.newOutfitCount} new outfits`, "");
      if (purchase.pairings.length) out.push(`Pairings: ${purchase.pairings.map((p) => `${p.itemId} (${p.note})`).join("; ")}`, "");
      if (purchase.similar.length) out.push(`Similar: ${purchase.similar.map((s) => `${s.itemId} ${s.similarity.toFixed(2)} (${s.note})`).join("; ")}`, "");
    }
    if (fit) {
      out.push(`Fit: proportions ${fit.proportions.score} (${fit.proportions.summary}) · colour ${fit.colour.score} (${fit.colour.summary}) · style ${fit.style.score} (${fit.style.summary}) · overall ${fit.overall}`, "");
      out.push(...fit.reasoning.map((r) => `- ${r}`), "", `Styling: ${fit.stylingNotes.join(" ")}`, "");
    }
  }
  out.push("## Tagging", "", "| Photo | Result | Issues |", "|---|---|---|");
  for (const o of outcomes.filter((o) => o.kind === "tagging")) out.push(`| ${o.id} | ${o.summary} | ${o.failures.join("; ") || "✓"} |`);
  return out.join("\n") + "\n";
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
