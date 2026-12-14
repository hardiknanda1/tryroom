"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { createTryOn } from "@/server/actions/tryon";
import { ImagePicker } from "@/components/ui/image-picker";
import { FormMessage } from "@/components/ui/fields";
import { Arrow, SubmitButton } from "@/components/ui/button";

type Piece = { id: string; url: string; label: string };

export function TryOnForm({ portraitUrl, wardrobe }: { portraitUrl: string | null; wardrobe: Piece[] }) {
  const [state, action] = useActionState(createTryOn, undefined);
  const [source, setSource] = useState<"upload" | "wardrobe">(wardrobe.length ? "wardrobe" : "upload");
  const [picked, setPicked] = useState<string | null>(null);
  const [hasPerson, setHasPerson] = useState(!!portraitUrl);
  const [hasGarment, setHasGarment] = useState(false);
  const ready = hasPerson && (source === "upload" ? hasGarment : !!picked);

  return (
    <form action={action} className="rule grid gap-12 pt-12 md:grid-cols-12 md:gap-10">
      <div className="md:col-span-4">
        <p className="label mb-4 flex justify-between">
          <span>01 · You</span>
          {portraitUrl && <span className="normal-case tracking-normal">From your profile</span>}
        </p>
        <ImagePicker name="person" initialUrl={portraitUrl} prompt="Full-length photo" onChange={() => setHasPerson(true)} />
        {!portraitUrl && (
          <p className="mt-3 text-[12.5px] text-muted">
            Tip: save a portrait in your <Link href="/profile" className="link text-ink">profile</Link> to skip this step.
          </p>
        )}
      </div>

      <div className="md:col-span-5">
        <div className="mb-4 flex items-baseline justify-between">
          <p className="label">02 · The piece</p>
          {wardrobe.length > 0 && (
            <div className="flex gap-5 text-[12.5px]">
              {(["wardrobe", "upload"] as const).map((s) => (
                <button key={s} type="button" onClick={() => setSource(s)} aria-current={source === s ? "page" : undefined} className={`link ${source === s ? "text-ink" : "text-muted hover:text-ink"}`}>
                  {s === "wardrobe" ? "From wardrobe" : "Upload"}
                </button>
              ))}
            </div>
          )}
        </div>
        {source === "upload" ? (
          <ImagePicker name="garment" prompt="The garment" hint="A clear product image works best" onChange={setHasGarment} />
        ) : (
          <>
            <input type="hidden" name="wardrobeItemId" value={picked ?? ""} />
            <div className="grid max-h-[640px] grid-cols-3 gap-2 overflow-y-auto pr-1">
              {wardrobe.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setPicked(w.id)}
                  className={`group relative aspect-[3/4] overflow-hidden bg-paper-2 transition-opacity duration-300 ${picked && picked !== w.id ? "opacity-45 hover:opacity-80" : ""}`}
                  aria-pressed={picked === w.id}
                  title={w.label}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.url} alt={w.label} className="absolute inset-0 size-full object-cover" />
                  {picked === w.id && <span className="absolute top-2 right-2 size-2 rounded-full bg-paper ring-4 ring-ink" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col justify-end gap-5 md:col-span-3">
        <p className="display text-[32px] leading-[1.05]">
          You, <em className="text-muted">wearing it.</em>
        </p>
        <p className="text-[13.5px] leading-relaxed text-muted">Images are used only to render this try-on and are stored privately in your account.</p>
        <FormMessage state={state} />
        <div>
          <SubmitButton pendingLabel="Preparing" disabled={!ready}>
            Try it on <Arrow />
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
