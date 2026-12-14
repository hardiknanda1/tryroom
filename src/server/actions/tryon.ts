"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { saveImage, UploadError } from "@/server/storage";
import { enqueue, runTryOnPipeline } from "@/server/pipelines";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

export async function createTryOn(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const profile = db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).get();

  try {
    const personFile = form.get("person") as File | null;
    const personKey =
      personFile && personFile.size > 0 ? await saveImage(personFile, user.id, "try-on") : profile?.portraitKey;
    if (!personKey) return { error: "Add a full-length photo of yourself." };

    let garmentKey: string | undefined;
    let wardrobeItemId: string | null = null;
    const garmentFile = form.get("garment") as File | null;
    const fromWardrobe = String(form.get("wardrobeItemId") ?? "");
    if (garmentFile && garmentFile.size > 0) {
      garmentKey = await saveImage(garmentFile, user.id, "try-on");
    } else if (fromWardrobe) {
      const item = db.select().from(schema.wardrobeItems).where(and(eq(schema.wardrobeItems.id, fromWardrobe), eq(schema.wardrobeItems.userId, user.id))).get();
      garmentKey = item?.imageKey;
      wardrobeItemId = item?.id ?? null;
    }
    if (!garmentKey) return { error: "Choose a garment to try on." };

    const id = newId("try_");
    db.insert(schema.tryOns).values({ id, userId: user.id, personKey, garmentKey, wardrobeItemId, status: "processing" }).run();
    after(enqueue(id, () => runTryOnPipeline(id)));
    revalidatePath("/try-on");
    redirect(`/try-on/${id}`);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
}

export async function retryTryOn(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const t = db.select().from(schema.tryOns).where(and(eq(schema.tryOns.id, id), eq(schema.tryOns.userId, user.id))).get();
  if (!t) return;
  db.update(schema.tryOns).set({ status: "processing", providerJobId: null, errorMessage: null, resultKey: null }).where(eq(schema.tryOns.id, id)).run();
  after(enqueue(id, () => runTryOnPipeline(id)));
  revalidatePath(`/try-on/${id}`);
}
