"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { imageInput, saveImage, storage, UploadError } from "@/server/storage";
import { getAiProvider } from "@/server/ai";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

/** Upload one or more garments. Each is sent to the categoriser; if it can't tag, the user does. */
export async function addWardrobeItems(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Choose at least one photo." };
  if (files.length > 24) return { error: "Upload up to 24 pieces at a time." };

  const ai = getAiProvider();
  try {
    for (const file of files) {
      const key = await saveImage(file, user.id, "wardrobe");
      const result = await ai.categorizeGarment(imageInput(key));
      const tags = result.status === "complete" ? result.data : null;
      db.insert(schema.wardrobeItems)
        .values({
          id: newId("itm_"),
          userId: user.id,
          imageKey: key,
          category: tags?.category,
          colour: tags?.colour,
          pattern: tags?.pattern,
          style: tags?.style,
          season: tags?.season,
          aiStatus: tags ? "complete" : "manual",
          aiTags: tags,
        })
        .run();
    }
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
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
