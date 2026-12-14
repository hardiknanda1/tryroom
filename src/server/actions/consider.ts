"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { saveImage, storage, UploadError } from "@/server/storage";
import { enqueue, runConsiderationPipeline, tagWardrobeItem } from "@/server/pipelines";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

export async function createConsideration(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  let key: string;
  try {
    key = await saveImage(form.get("image") as File, user.id, "considered");
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  const price = parseFloat(String(form.get("price") ?? ""));
  const id = newId("con_");
  db.insert(schema.considerations)
    .values({
      id,
      userId: user.id,
      imageKey: key,
      title: String(form.get("title") ?? "").trim() || null,
      retailer: String(form.get("retailer") ?? "").trim() || null,
      url: String(form.get("url") ?? "").trim() || null,
      priceCents: Number.isFinite(price) ? Math.round(price * 100) : null,
      status: "processing",
    })
    .run();
  after(enqueue(id, () => runConsiderationPipeline(id)));
  revalidatePath("/consider");
  redirect(`/consider/${id}`);
}

export async function rerunConsideration(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const c = db.select().from(schema.considerations).where(and(eq(schema.considerations.id, id), eq(schema.considerations.userId, user.id))).get();
  if (c) {
    db.update(schema.considerations).set({ status: "processing", errorMessage: null }).where(eq(schema.considerations.id, c.id)).run();
    after(enqueue(c.id, () => runConsiderationPipeline(c.id)));
  }
  revalidatePath(`/consider/${id}`);
}

export async function deleteConsideration(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const c = db.select().from(schema.considerations).where(and(eq(schema.considerations.id, id), eq(schema.considerations.userId, user.id))).get();
  if (c) {
    db.delete(schema.considerations).where(eq(schema.considerations.id, id)).run();
    await storage.delete(c.imageKey);
  }
  revalidatePath("/consider");
  redirect("/consider");
}

/** Bought it: move the considered piece into the wardrobe. */
export async function addConsiderationToWardrobe(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const c = db.select().from(schema.considerations).where(and(eq(schema.considerations.id, id), eq(schema.considerations.userId, user.id))).get();
  if (!c) return;
  const data = await storage.get(c.imageKey);
  if (!data) return;
  const key = `${user.id}/wardrobe/${newId()}.${c.imageKey.split(".").pop()}`;
  await storage.put(key, data.data, data.mimeType);
  const itemId = newId("itm_");
  db.insert(schema.wardrobeItems)
    .values({ id: itemId, userId: user.id, imageKey: key, name: c.title, brand: c.retailer, embedding: c.embedding, aiStatus: "pending" })
    .run();
  after(enqueue(itemId, () => tagWardrobeItem(itemId)));
  revalidatePath("/wardrobe");
  redirect(`/wardrobe/${itemId}`);
}
