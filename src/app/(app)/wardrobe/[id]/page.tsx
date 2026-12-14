import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/server/auth/session";
import { db, schema } from "@/server/db";
import { fileUrl } from "@/server/storage";
import { Plate } from "@/components/ui/plate";
import { ItemForm } from "./item-form";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const item = db.select().from(schema.wardrobeItems).where(and(eq(schema.wardrobeItems.id, id), eq(schema.wardrobeItems.userId, user.id))).get();
  if (!item) notFound();

  return (
    <div className="grid gap-12 pt-10 md:grid-cols-12 md:gap-16 md:pt-14">
      <div className="md:col-span-6">
        <div className="md:sticky md:top-28">
          <Link href="/wardrobe" className="label link mb-6 inline-block hover:text-ink">← Wardrobe</Link>
          <Plate src={fileUrl(item.imageKey)} alt={item.name ?? ""} aspect="aspect-[4/5]" className="rise" />
        </div>
      </div>
      <div className="md:col-span-6 md:pt-14">
        <p className="label mb-4">
          {item.aiStatus === "complete" ? "Tagged automatically · review below" : "Tagged by you"}
        </p>
        <h1 className="display mb-12 text-[64px]">{item.name ?? item.category ?? "Untitled piece"}</h1>
        <ItemForm item={item} />
      </div>
    </div>
  );
}
