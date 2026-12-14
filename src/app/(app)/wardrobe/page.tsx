import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { getWardrobe } from "@/server/queries";
import { fileUrl } from "@/server/storage";
import { PageHeader } from "@/components/ui/page-header";
import { Plate } from "@/components/ui/plate";
import { colourHex } from "@/lib/options";
import { AddPieces } from "./add-pieces";
import { AutoRefresh } from "@/components/auto-refresh";

export const metadata = { title: "Wardrobe" };

export default async function WardrobePage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const user = await requireUser();
  const all = getWardrobe(user.id);
  const active = (await searchParams).c;
  const categories = [...new Set(all.map((i) => i.category).filter(Boolean))] as string[];
  const items = active === "untagged" ? all.filter((i) => !i.category && i.aiStatus !== "pending") : active ? all.filter((i) => i.category === active) : all;
  const untagged = all.filter((i) => !i.category && i.aiStatus !== "pending").length;
  const tagging = all.filter((i) => i.aiStatus === "pending").length;

  return (
    <>
      <PageHeader
        eyebrow={`${all.length} ${all.length === 1 ? "piece" : "pieces"}`}
        title={<>The <em>wardrobe.</em></>}
        lede="Photograph what you own, one piece per image, laid flat or on a hanger. Every piece becomes something new purchases are measured against."
        aside={<AddPieces />}
      />

      {tagging > 0 && <AutoRefresh every={3000} />}
      {all.length > 0 && (
        <nav className="rule flex flex-wrap gap-x-7 gap-y-2 py-5 text-[13.5px]">
          <FilterLink href="/wardrobe" active={!active}>All</FilterLink>
          {categories.sort().map((c) => (
            <FilterLink key={c} href={`/wardrobe?c=${encodeURIComponent(c)}`} active={active === c}>
              {c} <span className="text-muted tabular-nums">{all.filter((i) => i.category === c).length}</span>
            </FilterLink>
          ))}
          {tagging > 0 && (
            <span className="ml-auto flex items-center gap-2 text-muted">
              <span className="breathe size-1.5 rounded-full bg-ink" />
              Tagging {tagging} {tagging === 1 ? "piece" : "pieces"}
            </span>
          )}
          {untagged > 0 && (
            <FilterLink href="/wardrobe?c=untagged" active={active === "untagged"}>
              Untagged <span className="text-muted tabular-nums">{untagged}</span>
            </FilterLink>
          )}
        </nav>
      )}

      {items.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 pt-8 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => (
            <Link key={item.id} href={`/wardrobe/${item.id}`} className="group">
              <Plate src={fileUrl(item.imageKey)} alt={item.name ?? ""} className="[&_img]:group-hover:scale-[1.03]" />
              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {item.aiStatus === "pending" && !item.name ? (
                    <>
                      <p className="breathe h-[1.2em] w-2/3 bg-paper-3" />
                      <p className="mt-1.5 text-[12.5px] text-muted">Tagging…</p>
                    </>
                  ) : (
                    <>
                      <p className="truncate text-[14.5px]">{item.name ?? item.category ?? "Untitled"}</p>
                      <p className="truncate text-[12.5px] text-muted">
                        {[item.category && item.name ? item.category : null, item.pattern, item.style].filter(Boolean).join(" · ") ||
                          (item.category ? "" : "Add details")}
                      </p>
                    </>
                  )}
                </div>
                {item.colour && <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: colourHex(item.colour) }} title={item.colour} />}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rule py-24 text-center">
          <p className="display text-[44px] text-ink-2">Nothing here yet.</p>
          <p className="mt-3 text-[15px] text-muted">Start with the ten pieces you wear most.</p>
        </div>
      )}
    </>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`link transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}>
      {children}
    </Link>
  );
}
