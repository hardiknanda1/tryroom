"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { saveImage, storage, UploadError } from "@/server/storage";
import { enqueue, tagWardrobeItem } from "@/server/pipelines";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

/** Upload one or more garments. Each is sent to the categoriser; if it can't tag, the user does. */
export async function addWardrobeItems(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Choose at least one photo." };
  if (files.length > 24) return { error: "Upload up to 24 pieces at a time." };

  const ids: string[] = [];
  try {
    for (const file of files) {
      const key = await saveImage(file, user.id, "wardrobe");
      const id = newId("itm_");
      db.insert(schema.wardrobeItems).values({ id, userId: user.id, imageKey: key, aiStatus: "pending" }).run();
      ids.push(id);
    }
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  // Tag and embed after the response is sent; the wardrobe page refreshes while this runs.
  for (const id of ids) after(enqueue(id, () => tagWardrobeItem(id)));
  revalidatePath("/wardrobe");
  return { ok: true, message: `${files.length} ${files.length === 1 ? "piece" : "pieces"} added` };
}

export async function updateWardrobeItem(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id"));
  const s = (k: string) => String(form.get(k) ?? "").trim() || null;
  db.update(schema.wardrobeItems)
    .set({
      name: s("name"),
      category: s("category"),
      colour: s("colour"),
      pattern: s("pattern"),
      style: s("style"),
      season: s("season"),
      brand: s("brand"),
      notes: s("notes"),
    })
    .where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.userId, user.id)))
    .run();
  revalidatePath("/wardrobe");
  return { ok: true, message: "Saved" };
}

export async function deleteWardrobeItem(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const item = db
    .select()
    .from(schema.wardrobeItems)
    .where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.userId, user.id)))
    .get();
  if (item) {
    db.delete(schema.wardrobeItems).where(eq(schema.wardrobeItems.id, id)).run();
    await storage.delete(item.imageKey);
  }
  revalidatePath("/wardrobe");
  redirect("/wardrobe");
}

export async function retagWardrobeItem(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const item = db.select().from(schema.wardrobeItems).where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.userId, user.id))).get();
  if (!item) return;
  db.update(schema.wardrobeItems).set({ aiStatus: "pending" }).where(eq(schema.wardrobeItems.id, id)).run();
  after(enqueue(id, () => tagWardrobeItem(id, { overwrite: true })));
  revalidatePath(`/wardrobe/${id}`);
}
