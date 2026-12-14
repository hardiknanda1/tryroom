"use server";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { saveImage, storage, UploadError } from "@/server/storage";
import { eq } from "drizzle-orm";
import type { FormState } from "./types";

const num = (v: FormDataEntryValue | null) => {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};
const str = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s || null;
};

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = {
    heightCm: num(form.get("heightCm")) ?? null,
    weightKg: num(form.get("weightKg")) ?? null,
    measurements: {
      chest: num(form.get("chest")),
      waist: num(form.get("waist")),
      hips: num(form.get("hips")),
      shoulders: num(form.get("shoulders")),
      inseam: num(form.get("inseam")),
    },
    bodyShape: str(form.get("bodyShape")),
    faceShape: str(form.get("faceShape")),
    skinTone: str(form.get("skinTone")),
    undertone: str(form.get("undertone")),
    colourSeason: str(form.get("colourSeason")),
    styles: form.getAll("styles").map(String),
    favouriteColours: form.getAll("favouriteColours").map(String),
    avoidColours: form.getAll("avoidColours").map(String),
    fit: str(form.get("fit")),
    occasions: form.getAll("occasions").map(String),
    sizes: {
      tops: str(form.get("size_tops")) ?? undefined,
      bottoms: str(form.get("size_bottoms")) ?? undefined,
      dresses: str(form.get("size_dresses")) ?? undefined,
      outerwear: str(form.get("size_outerwear")) ?? undefined,
      shoes: str(form.get("size_shoes")) ?? undefined,
    },
    brands: str(form.get("brands")),
    budget: str(form.get("budget")),
    updatedAt: new Date(),
  };
  db.insert(schema.profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: schema.profiles.userId, set: values })
    .run();
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved" };
}

export async function savePortrait(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    const key = await saveImage(form.get("portrait") as File, user.id, "portrait");
    const prev = db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).get();
    if (prev?.portraitKey) await storage.delete(prev.portraitKey);
    db.insert(schema.profiles)
      .values({ userId: user.id, portraitKey: key })
      .onConflictDoUpdate({ target: schema.profiles.userId, set: { portraitKey: key } })
      .run();
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
