import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { getAiProvider } from "@/server/ai";
import { imageInput, storage } from "@/server/storage";
import { newId } from "@/lib/id";

/**
 * Runs fit analysis (feature 2) then purchase intelligence (feature 4) for a
 * considered piece. Today this runs inline; move it to a queue worker when
 * real models make it slow — the status column already supports that.
 */
export async function runConsiderationPipeline(considerationId: string) {
  const c = db.select().from(schema.considerations).where(eq(schema.considerations.id, considerationId)).get();
  if (!c) return;
  const ai = getAiProvider();
  const profile = db.select().from(schema.profiles).where(eq(schema.profiles.userId, c.userId)).get() ?? null;
  const wardrobe = db.select().from(schema.wardrobeItems).where(eq(schema.wardrobeItems.userId, c.userId)).all();
  const image = imageInput(c.imageKey);

  try {
    const fit = await ai.analyzeGarmentFit({ image, profile });
    const fitReport = fit.status === "complete" ? fit.data : null;
    const purchase = await ai.evaluatePurchase({ image, profile, wardrobe, fit: fitReport });
    const purchaseReport = purchase.status === "complete" ? purchase.data : null;
    db.update(schema.considerations)
      .set({
        fitReport,
        purchaseReport,
        verdict: purchaseReport?.verdict ?? null,
        status: fitReport && purchaseReport ? "complete" : "pending",
        provider: ai.name,
      })
      .where(eq(schema.considerations.id, c.id))
      .run();
  } catch (err) {
    console.error("consideration pipeline failed", err);
    db.update(schema.considerations).set({ status: "failed", provider: ai.name }).where(eq(schema.considerations.id, c.id)).run();
  }
}

export async function runTryOnPipeline(tryOnId: string) {
  const t = db.select().from(schema.tryOns).where(eq(schema.tryOns.id, tryOnId)).get();
  if (!t) return;
  const ai = getAiProvider();
  const profile = db.select().from(schema.profiles).where(eq(schema.profiles.userId, t.userId)).get() ?? null;
  try {
    const res = await ai.virtualTryOn({ person: imageInput(t.personKey), garment: imageInput(t.garmentKey), profile });
    if (res.status === "complete") {
      const ext = res.mimeType.split("/")[1] ?? "png";
      const key = `${t.userId}/try-on/${newId()}.${ext}`;
      await storage.put(key, res.image, res.mimeType);
      db.update(schema.tryOns).set({ status: "complete", resultKey: key, provider: ai.name }).where(eq(schema.tryOns.id, t.id)).run();
    } else {
      db.update(schema.tryOns).set({ status: "pending", provider: ai.name }).where(eq(schema.tryOns.id, t.id)).run();
    }
  } catch (err) {
    console.error("try-on pipeline failed", err);
    db.update(schema.tryOns).set({ status: "failed", provider: ai.name }).where(eq(schema.tryOns.id, t.id)).run();
  }
}
