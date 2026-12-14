import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/session";
import { db, schema } from "@/server/db";
import { fileUrl } from "@/server/storage";
import { Plate } from "@/components/ui/plate";

export const metadata = { title: "Try-on" };

export default async function TryOnResultPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = db.select().from(schema.tryOns).where(and(eq(schema.tryOns.id, id), eq(schema.tryOns.userId, user.id))).get();
  if (!t) notFound();

  return (
    <div className="pt-10 md:pt-14">
      <Link href="/try-on" className="label link mb-10 inline-block hover:text-ink">← Try on</Link>
      <div className="grid items-end gap-6 md:grid-cols-12">
        <figure className="md:col-span-3">
          <Plate src={fileUrl(t.personKey)} className="rise" />
          <figcaption className="label mt-3">You</figcaption>
        </figure>
        <span className="display hidden pb-16 text-center text-[48px] text-muted md:col-span-1 md:block">+</span>
        <figure className="md:col-span-2">
          <Plate src={fileUrl(t.garmentKey)} className="rise-2" />
          <figcaption className="label mt-3">The piece</figcaption>
        </figure>
        <span className="display hidden pb-16 text-center text-[48px] text-muted md:col-span-1 md:block">=</span>
        <figure className="md:col-span-5">
          {t.resultKey ? (
            <Plate src={fileUrl(t.resultKey)} aspect="aspect-[4/5]" className="rise-3" />
          ) : (
            <div className="rise-3 relative aspect-[4/5] overflow-hidden bg-ink text-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(t.personKey)} alt="" className="absolute inset-0 size-full object-cover opacity-20 blur-sm grayscale" />
              <div className="absolute inset-0 flex flex-col justify-end p-8">
                <p className="label mb-4 flex items-center gap-3 text-paper/60!">
                  <span className={`size-1.5 rounded-full ${t.status === "failed" ? "bg-accent" : "breathe bg-paper"}`} />
                  {t.status === "failed" ? "Render failed" : "Awaiting render"}
                </p>
                <p className="display text-[44px] leading-[1.02]">
                  {t.status === "failed" ? "Something went wrong." : <>Your try-on is saved. <em className="text-paper/50">It renders once a model is connected.</em></>}
                </p>
              </div>
            </div>
          )}
          <figcaption className="label mt-3">Result</figcaption>
        </figure>
      </div>
    </div>
  );
}
