import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db";
import type { Profile } from "@/server/db/schema";

export const getProfile = (userId: string) =>
  db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).get() ?? null;

export const getWardrobe = (userId: string) =>
  db.select().from(schema.wardrobeItems).where(eq(schema.wardrobeItems.userId, userId)).orderBy(desc(schema.wardrobeItems.createdAt)).all();

export const getConsiderations = (userId: string) =>
  db.select().from(schema.considerations).where(eq(schema.considerations.userId, userId)).orderBy(desc(schema.considerations.createdAt)).all();

export const getTryOns = (userId: string) =>
  db.select().from(schema.tryOns).where(eq(schema.tryOns.userId, userId)).orderBy(desc(schema.tryOns.createdAt)).all();

export const getUpcomingBookings = (userId: string) =>
  db
    .select({ booking: schema.bookings, stylist: schema.stylists })
    .from(schema.bookings)
    .innerJoin(schema.stylists, eq(schema.stylists.id, schema.bookings.stylistId))
    .where(and(eq(schema.bookings.userId, userId), gte(schema.bookings.startsAt, new Date(Date.now() - 2 * 3600_000)), inArray(schema.bookings.status, ["confirmed"])))
    .orderBy(schema.bookings.startsAt)
    .all();

/** Which parts of the profile are filled in. Drives the completeness prompt. */
export function profileCompleteness(p: Profile | null) {
  const checks: [string, boolean][] = [
    ["Height", !!p?.heightCm],
    ["Weight", !!p?.weightKg],
    ["Measurements", !!p && Object.values(p.measurements ?? {}).filter(Boolean).length >= 3],
    ["Body shape", !!p?.bodyShape],
    ["Face shape", !!p?.faceShape],
    ["Skin tone", !!p?.skinTone],
    ["Undertone", !!p?.undertone],
    ["Colour season", !!p?.colourSeason],
    ["Style", (p?.styles?.length ?? 0) > 0],
    ["Colours", (p?.favouriteColours?.length ?? 0) > 0],
    ["Sizes", !!p && Object.values(p.sizes ?? {}).filter(Boolean).length >= 2],
    ["Portrait", !!p?.portraitKey],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return { done, total: checks.length, missing: checks.filter(([, ok]) => !ok).map(([k]) => k) };
}
