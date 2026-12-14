import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getBooking } from "@/server/bookings";
import { getPaymentProvider } from "@/server/payments";
import { payForBooking } from "@/server/actions/bookings";
import { LocalTime } from "@/components/ui/local-time";
import { Arrow, SubmitButton } from "@/components/ui/button";
import { money } from "@/lib/format";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const row = getBooking((await params).id, user.id);
  if (!row) notFound();
  const { booking: b, stylist: s } = row;
  if (b.status !== "pending_payment") redirect(`/consultations/${b.id}`);
  const provider = getPaymentProvider();

  return (
    <div className="mx-auto max-w-2xl pt-14 md:pt-20">
      <Link href={`/stylists/${s.slug}`} className="label link mb-10 inline-block hover:text-ink">← Change time</Link>
      <p className="label mb-5">Checkout</p>
      <h1 className="display text-[clamp(56px,7vw,96px)]">
        {s.name.split(" ")[0]}, <em className="text-muted">{s.sessionMinutes} minutes.</em>
      </h1>

      <dl className="mt-14 text-[16px]">
        {[
          ["Stylist", `${s.name} — ${s.title}`],
          ["When", <LocalTime key="t" ms={b.startsAt.getTime()} />],
          ["Where", "Video, in your browser"],
        ].map(([k, v]) => (
          <div key={String(k)} className="rule flex justify-between gap-6 py-4">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
        <div className="rule flex items-baseline justify-between py-6">
          <dt className="label text-ink!">Total</dt>
          <dd className="display text-[48px] tabular-nums">{money(b.priceCents, b.currency)}</dd>
        </div>
      </dl>

      <form action={payForBooking} className="mt-6 space-y-5">
        <input type="hidden" name="id" value={b.id} />
        <SubmitButton pendingLabel="Processing" className="w-full py-4!">
          Pay {money(b.priceCents, b.currency)} <Arrow />
        </SubmitButton>
        <p className="text-center text-[12.5px] text-muted">
          {provider.isTest
            ? "Test mode. No card is charged; payment settles instantly."
            : "Payments are processed securely. Free cancellation up to 24 hours before."}
        </p>
      </form>
    </div>
  );
}
