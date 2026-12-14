import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/session";
import { db, schema } from "@/server/db";
import { fileUrl } from "@/server/storage";
import { Plate } from "@/components/ui/plate";
import { ItemForm } from "./item-form";
import { AutoRefresh } from "@/components/auto-refresh";
import { isRunning, recoverIfInterrupted } from "@/server/pipelines";
import { retagWardrobeItem } from "@/server/actions/wardrobe";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const item = db.select().from(schema.wardrobeItems).where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.userId, user.id))).get();
  if (!item) notFound();
  if (item.aiStatus === "pending" && !isRunning(item.id) && recoverIfInterrupted("wardrobe", item.id, item.createdAt)) item.aiStatus = "failed";
  const tagging = item.aiStatus === "pending";
  const statusLine = {
    pending: "Tagging…",
    complete: `Tagged automatically${item.aiTags ? ` · ${Math.round(item.aiTags.confidence * 100)}% sure` : ""} · review below`,
    failed: "Automatic tagging failed · tag it yourself or try again",
    manual: "Tagged by you",
  }[item.aiStatus];

  return (
    <div className="grid gap-12 pt-10 md:grid-cols-12 md:gap-16 md:pt-14">
      <div className="md:col-span-6">
        <div className="md:sticky md:top-28">
          <Link href="/wardrobe" className="label link mb-6 inline-block hover:text-ink">← Wardrobe</Link>
          <Plate src={fileUrl(item.imageKey)} alt={item.name ?? ""} aspect="aspect-[4/5]" className="rise" />
        </div>
      </div>
      <div className="md:col-span-6 md:pt-14">
        {tagging && <AutoRefresh />}
        <div className="mb-4 flex items-center justify-between gap-6">
          <p className="label flex items-center gap-2.5">
            {tagging && <span className="breathe size-1.5 rounded-full bg-ink" />}
            {statusLine}
          </p>
          {!tagging && (
            <form action={retagWardrobeItem}>
              <input type="hidden" name="id" value={item.id} />
              <button className="link text-[12.5px] text-muted hover:text-ink">Re-tag automatically</button>
            </form>
          )}
        </div>
        <h1 className="display mb-12 text-[64px]">{item.name ?? item.category ?? (tagging ? "…" : "Untitled piece")}</h1>
        {/* Remount the form once tags arrive so it shows them. */}
        <ItemForm key={item.aiStatus} item={item} />
      </div>
    </div>
  );
}
