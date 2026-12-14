import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";

export function getBooking(id: string, userId: string) {
  return (
    db
      .select({ booking: schema.bookings, stylist: schema.stylists })
      .from(schema.bookings)
      .innerJoin(schema.stylists, eq(schema.stylists.id, schema.bookings.stylistId))
      .where(and(eq(schema.bookings.id, id), eq(schema.bookings.userId, userId)))
      .get() ?? null
  );
}

/** The room opens 10 minutes before the start and closes 30 minutes after the end. */
export function roomWindow(b: { startsAt: Date; durationMin: number }) {
  const opens = b.startsAt.getTime() - 10 * 60_000;
  const closes = b.startsAt.getTime() + (b.durationMin + 30) * 60_000;
  const now = Date.now();
  return { opens, closes, isOpen: now >= opens && now <= closes, isPast: now > closes };
}
