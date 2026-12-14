import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { AiError, getAnalysisProvider, getEmbedder, getTryOnProvider } from "@/server/ai";
import type { WardrobeCandidate } from "@/server/ai/types";
import { cosine } from "@/server/ai/embeddings";
import { imageInput, storage } from "@/server/storage";
import type { WardrobeItem } from "@/server/db/schema";
import { newId } from "@/lib/id";

/**
 * Background jobs. Actions schedule these with `after()` so the request
 * returns immediately and pages poll for the result. They run inside the
 * Next.js server process; move them to a queue worker for multi-instance
 * deployments — the status columns already support that.
 */

// Jobs queued or running in this process, so an interrupted job (server restart) can be told apart from a live one.
const g = globalThis as unknown as { __jobs?: Set<string>; __queued?: Set<string> };
const active = (g.__jobs ??= new Set());
const queued = (g.__queued ??= new Set());

/**
 * Schedules a job to run after the response is sent. The id is registered as
 * queued immediately, so pages rendered in the same request see it as live.
 */
export function enqueue(id: string, job: () => Promise<void>) {
  queued.add(id);
  return async () => {
    try {
      await job();
    } finally {
      queued.delete(id);
    }
  };
}

async function track(id: string, fn: () => Promise<void>) {
  if (active.has(id)) return;
  queued.delete(id);
  active.add(id);
  try {
    await fn();
  } finally {
    active.delete(id);
  }
}

const userMessage = (err: unknown, fallback: string) => {
  if (err instanceof AiError) return err.message;
  console.error(fallback, err);
  return fallback;
};

/* ───────────── Embeddings ───────────── */

let embedderBroken = false; // stop retrying a failed model load within one job batch

async function embedSafely(key: string): Promise<number[] | null> {
  if (embedderBroken) return null;
  try {
    return await getEmbedder().embed(imageInput(key));
  } catch (err) {
    embedderBroken = true;
    setTimeout(() => (embedderBroken = false), 5 * 60_000);
    console.warn("Image embeddings unavailable; falling back to tags only.", err);
    return null;
  }
}

/** Embeds wardrobe pieces that don't have a vector yet (e.g. uploaded before embeddings were enabled). */
async function backfillEmbeddings(items: WardrobeItem[]) {
  for (const item of items) {
    if (item.embedding) continue;
    const v = await embedSafely(item.imageKey);
    if (!v) return;
    item.embedding = v;
    db.update(schema.wardrobeItems).set({ embedding: v }).where(eq(schema.wardrobeItems.id, item.id)).run();
  }
}

/* ───────────── 3 · Wardrobe tagging ───────────── */

/** Tags and embeds a piece. Keeps what the user already typed unless `overwrite` is set (an explicit re-tag). */
export function tagWardrobeItem(itemId: string, { overwrite = false } = {}) {
  return track(itemId, async () => {
    const item = db.select().from(schema.wardrobeItems).where(eq(schema.wardrobeItems.id, itemId)).get();
    if (!item) return;
    const ai = getAnalysisProvider();
    const [tagged, embedding] = await Promise.all([
      ai.categorizeGarment(imageInput(item.imageKey)).catch((err) => {
        userMessage(err, "Tagging failed");
        return null;
      }),
      embedSafely(item.imageKey),
    ]);
    const tags = tagged?.status === "complete" ? tagged.data : null;
    // Re-read so anything the user typed while tagging ran is kept.
    const now = db.select().from(schema.wardrobeItems).where(eq(schema.wardrobeItems.id, itemId)).get();
    if (!now) return;
    const keep = <T,>(mine: T | null, theirs: T | undefined) => (overwrite && tags ? theirs ?? mine : mine ?? theirs);
    db.update(schema.wardrobeItems)
      .set({
        name: keep(now.name, tags?.name),
        category: keep(now.category, tags?.category),
        colour: keep(now.colour, tags?.colour),
        pattern: keep(now.pattern, tags?.pattern),
        style: keep(now.style, tags?.style),
        season: keep(now.season, tags?.season),
        aiTags: tags,
        aiStatus: tags ? "complete" : tagged === null ? "failed" : "manual",
        embedding: embedding ?? now.embedding,
      })
      .where(eq(schema.wardrobeItems.id, itemId))
      .run();
  });
}

/* ───────────── 2 + 4 · Considered pieces ───────────── */

const SHORTLIST = 20;
const MOST_SIMILAR = 6;

/**
 * Chooses which wardrobe pieces the evaluator sees: the most visually similar
 * (duplicate candidates), then a spread across other categories (pairing
 * candidates), most recent first.
 */
function shortlist(wardrobe: WardrobeItem[], candidateVec: number[] | null): WardrobeCandidate[] {
  const scored = wardrobe.map((item) => ({
    item,
    similarity: candidateVec && item.embedding ? Math.round(cosine(candidateVec, item.embedding) * 100) / 100 : null,
  }));
  if (scored.length <= SHORTLIST) {
    return scored.sort((a, b) => (b.similarity ?? -1) - (a.similarity ?? -1));
  }
  const bySimilarity = scored.filter((s) => s.similarity != null).sort((a, b) => b.similarity! - a.similarity!);
  const picked = bySimilarity.slice(0, MOST_SIMILAR);
  const taken = new Set(picked.map((p) => p.item.id));

  // Round-robin across categories for breadth.
  const buckets = new Map<string, WardrobeCandidate[]>();
  for (const s of scored) {
    if (taken.has(s.item.id)) continue;
    const k = s.item.category ?? "Untagged";
    buckets.set(k, [...(buckets.get(k) ?? []), s]);
  }
  const queues = [...buckets.values()];
  while (picked.length < SHORTLIST && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && picked.length < SHORTLIST) picked.push(next);
    }
  }
  return picked;
}

export function runConsiderationPipeline(considerationId: string) {
  return track(considerationId, async () => {
    const c = db.select().from(schema.considerations).where(eq(schema.considerations.id, considerationId)).get();
    if (!c) return;
    const ai = getAnalysisProvider();
    const set = (v: Partial<typeof schema.considerations.$inferInsert>) =>
      db.update(schema.considerations).set(v).where(eq(schema.considerations.id, c.id)).run();
    set({ status: "processing", errorMessage: null, provider: ai.name });

    try {
      const profile = db.select().from(schema.profiles).where(eq(schema.profiles.userId, c.userId)).get() ?? null;
      const wardrobe = db.select().from(schema.wardrobeItems).where(eq(schema.wardrobeItems.userId, c.userId)).all();
      const image = imageInput(c.imageKey);

      const vec = c.embedding ?? (await embedSafely(c.imageKey));
      if (vec) await backfillEmbeddings(wardrobe);
      const candidates = shortlist(wardrobe, vec);

      const fit = await ai.analyzeGarmentFit({ image, profile });
      const fitReport = fit.status === "complete" ? fit.data : null;
      const purchase = await ai.evaluatePurchase({ image, profile, candidates, wardrobeSize: wardrobe.length, fit: fitReport, listing: c });
      const purchaseReport = purchase.status === "complete" ? purchase.data : null;

      set({
        embedding: vec,
        fitReport,
        purchaseReport,
        verdict: purchaseReport?.verdict ?? null,
        status: fitReport && purchaseReport ? "complete" : "pending",
        errorMessage: fit.status === "pending" ? fit.message : purchase.status === "pending" ? purchase.message : null,
      });
    } catch (err) {
      set({ status: "failed", errorMessage: userMessage(err, "The analysis didn't complete. Please run it again.") });
    }
  });
}

/* ───────────── 5 · Try-on ───────────── */

const POLL_EVERY_MS = 3_000;
const TRYON_TIMEOUT_MS = 5 * 60_000;

export function runTryOnPipeline(tryOnId: string) {
  return track(tryOnId, async () => {
    const t = db.select().from(schema.tryOns).where(eq(schema.tryOns.id, tryOnId)).get();
    if (!t) return;
    const provider = getTryOnProvider();
    const set = (v: Partial<typeof schema.tryOns.$inferInsert>) =>
      db.update(schema.tryOns).set(v).where(eq(schema.tryOns.id, t.id)).run();

    try {
      let jobId = t.providerJobId;
      if (!jobId) {
        const profile = db.select().from(schema.profiles).where(eq(schema.profiles.userId, t.userId)).get() ?? null;
        const started = await provider.start({ person: imageInput(t.personKey), garment: imageInput(t.garmentKey), profile });
        if (started.status === "pending") {
          set({ status: "pending", errorMessage: started.message, provider: provider.name });
          return;
        }
        jobId = started.jobId;
        set({ status: "processing", providerJobId: jobId, errorMessage: null, provider: provider.name });
      }

      const deadline = Date.now() + TRYON_TIMEOUT_MS;
      while (Date.now() < deadline) {
        const res = await provider.poll(jobId);
        if (res.status === "complete") {
          const ext = res.mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
          const key = `${t.userId}/try-on/${newId()}.${ext}`;
          await storage.put(key, res.image, res.mimeType);
          set({ status: "complete", resultKey: key, errorMessage: null });
          return;
        }
        if (res.status === "failed") {
          set({ status: "failed", errorMessage: res.message });
          return;
        }
        await new Promise((r) => setTimeout(r, POLL_EVERY_MS));
      }
      set({ status: "failed", errorMessage: "The try-on took too long. Please try again." });
    } catch (err) {
      set({ status: "failed", errorMessage: userMessage(err, "The try-on didn't complete. Please try again.") });
    }
  });
}

/* ───────────── Recovery ───────────── */

/**
 * Called when a page shows a job that says it's running but no longer is in
 * this process (the server restarted). Try-ons with a provider job id resume
 * polling; other work is marked failed so the user can re-run it.
 */
export function recoverIfInterrupted(kind: "consideration" | "tryOn" | "wardrobe", id: string, startedAt: Date) {
  if (isRunning(id) || Date.now() - startedAt.getTime() < 60_000) return false;
  if (kind === "tryOn") {
    const t = db.select().from(schema.tryOns).where(eq(schema.tryOns.id, id)).get();
    if (t?.providerJobId) {
      void runTryOnPipeline(id);
      return true;
    }
    db.update(schema.tryOns).set({ status: "failed", errorMessage: "This try-on was interrupted. Please try again." }).where(eq(schema.tryOns.id, id)).run();
  } else if (kind === "consideration") {
    db.update(schema.considerations)
      .set({ status: "failed", errorMessage: "The analysis was interrupted. Run it again." })
      .where(and(eq(schema.considerations.id, id), eq(schema.considerations.status, "processing")))
      .run();
  } else {
    db.update(schema.wardrobeItems)
      .set({ aiStatus: "failed" })
      .where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.aiStatus, "pending")))
      .run();
  }
  return true;
}

export function isRunning(id: string) {
  return active.has(id) || queued.has(id);
}
