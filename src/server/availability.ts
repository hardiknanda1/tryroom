import "server-only";
import { and, eq, gte, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db";
import type { Stylist } from "@/server/db/schema";

const DAY = 86_400_000;
const HOLD_MS = 15 * 60_000; // unpaid bookings hold a slot for 15 minutes
const LEAD_MS = 2 * 60 * 60_000; // no bookings inside the next two hours

/** Open slots for the next `days` days. Schedule hours are interpreted in UTC. */
export function openSlots(stylist: Stylist, days = 14) {
  const now = Date.now();
  const taken = new Set(
    db
      .select({ startsAt: schema.bookings.startsAt, status: schema.bookings.status, createdAt: schema.bookings.createdAt })
      .from(schema.bookings)
      .where(
        and(
          eq(schema.bookings.stylistId, stylist.id),
          gte(schema.bookings.startsAt, new Date(now)),
          inArray(schema.bookings.status, ["confirmed", "pending_payment"]),
        ),
      )
      .all()
      .filter((b) => b.status === "confirmed" || now - b.createdAt.getTime() < HOLD_MS)
      .map((b) => b.startsAt.getTime()),
  );

  const start = new Date(now);
  const base = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const slots: Date[] = [];
  for (let d = 0; d < days; d++) {
    const dayStart = base + d * DAY;
    const hours = stylist.weeklyHours[String(new Date(dayStart).getUTCDay())] ?? [];
    for (const h of hours) {
      const t = dayStart + h * 3_600_000;
      if (t > now + LEAD_MS && !taken.has(t)) slots.push(new Date(t));
    }
  }
  return slots;
}

export function isSlotOpen(stylist: Stylist, at: Date) {
  return openSlots(stylist).some((s) => s.getTime() === at.getTime());
}
