"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireUser } from "@/server/auth/session";
import { isSlotOpen } from "@/server/availability";
import { getPaymentProvider } from "@/server/payments";
import { getVideoProvider } from "@/server/video";
import { newId } from "@/lib/id";
import type { FormState } from "./types";

export async function createBooking(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const stylist = db.select().from(schema.stylists).where(eq(schema.stylists.id, String(form.get("stylistId")))).get();
  if (!stylist) return { error: "Stylist not found." };
  const at = new Date(Number(form.get("startsAt")));
  if (!Number.isFinite(at.getTime())) return { error: "Choose a time." };
  if (!isSlotOpen(stylist, at)) return { error: "That time was just taken. Please choose another." };

  const id = newId("bkg_");
  db.insert(schema.bookings)
    .values({
      id,
      userId: user.id,
      stylistId: stylist.id,
      startsAt: at,
      durationMin: stylist.sessionMinutes,
      priceCents: stylist.priceCents,
      currency: stylist.currency,
      brief: String(form.get("brief") ?? "").trim() || null,
    })
    .run();
  redirect(`/consultations/${id}/checkout`);
}

export async function payForBooking(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const booking = db.select().from(schema.bookings).where(and(eq(schema.bookings.id, id), eq(schema.bookings.userId, user.id))).get();
  if (!booking || booking.status !== "pending_payment") redirect(`/consultations/${id}`);
  const stylist = db.select().from(schema.stylists).where(eq(schema.stylists.id, booking.stylistId)).get()!;

  const payments = getPaymentProvider();
  const { ref } = await payments.createCheckout({
    bookingId: booking.id,
    amountCents: booking.priceCents,
    currency: booking.currency,
    description: `Consultation with ${stylist.name}`,
  });
  const { status } = await payments.confirm(ref);
  db.insert(schema.payments)
    .values({
      id: newId("pay_"),
      bookingId: booking.id,
      provider: payments.name,
      providerRef: ref,
      amountCents: booking.priceCents,
      currency: booking.currency,
      status,
    })
    .run();
  if (status === "succeeded") {
    const { roomId } = await getVideoProvider().createRoom({ bookingId: booking.id, startsAt: booking.startsAt, durationMin: booking.durationMin });
    db.update(schema.bookings).set({ status: "confirmed", roomId }).where(eq(schema.bookings.id, booking.id)).run();
  }
  revalidatePath("/consultations");
  redirect(`/consultations/${booking.id}`);
}

export async function cancelBooking(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("id"));
  const booking = db.select().from(schema.bookings).where(and(eq(schema.bookings.id, id), eq(schema.bookings.userId, user.id))).get();
  if (!booking || booking.status === "cancelled") return;
  const payment = db.select().from(schema.payments).where(and(eq(schema.payments.bookingId, id), eq(schema.payments.status, "succeeded"))).get();
  if (payment) {
    const res = await getPaymentProvider().refund(payment.providerRef);
    if (res.status === "refunded") db.update(schema.payments).set({ status: "refunded" }).where(eq(schema.payments.id, payment.id)).run();
  }
  db.update(schema.bookings).set({ status: "cancelled" }).where(eq(schema.bookings.id, id)).run();
  revalidatePath("/consultations");
  redirect(`/consultations/${id}`);
}
