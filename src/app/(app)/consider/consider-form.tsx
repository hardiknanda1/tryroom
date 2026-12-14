"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { createConsideration } from "@/server/actions/consider";
import { ImagePicker } from "@/components/ui/image-picker";
import { Field, FormMessage } from "@/components/ui/fields";
import { Arrow, SubmitButton } from "@/components/ui/button";

export function ConsiderForm({ wardrobeCount }: { wardrobeCount: number }) {
  const [state, action] = useActionState(createConsideration, undefined);
  const [hasFile, setHasFile] = useState(false);
  return (
    <form action={action} className="rule grid gap-12 pt-12 md:grid-cols-12 md:gap-16">
      <div className="md:col-span-5">
        <ImagePicker name="image" required prompt="The piece" hint="A product shot or a photo in the shop" onChange={setHasFile} />
      </div>
      <div className="flex flex-col justify-between gap-12 md:col-span-6 md:col-start-7">
        <div className="space-y-9">
          <Field label="What is it" name="title" placeholder="e.g. Double-breasted wool coat" />
          <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            <Field label="Where from" name="retailer" placeholder="Shop or brand" />
            <Field label="Price" name="price" type="number" inputMode="decimal" step="0.01" suffix="GBP" />
          </div>
          <Field label="Link" name="url" type="url" placeholder="https://" />
        </div>
        <div className="space-y-5">
          <p className="text-[13.5px] leading-relaxed text-muted">
            {wardrobeCount === 0 ? (
              <>Your wardrobe is empty, so only fit will be assessed. <Link href="/wardrobe" className="link text-ink">Add pieces</Link> to compare.</>
            ) : (
              <>Compared against {wardrobeCount} {wardrobeCount === 1 ? "piece" : "pieces"} in your wardrobe.</>
            )}
          </p>
          <FormMessage state={state} />
          <SubmitButton pendingLabel="Analysing" disabled={!hasFile}>
            Analyse <Arrow />
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
