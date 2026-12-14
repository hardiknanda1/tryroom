"use client";
import { useActionState } from "react";
import type { WardrobeItem } from "@/server/db/schema";
import { deleteWardrobeItem, updateWardrobeItem } from "@/server/actions/wardrobe";
import { Choice, Field, FormMessage, Select, TextArea } from "@/components/ui/fields";
import { SubmitButton } from "@/components/ui/button";
import { CATEGORIES, PALETTE, PATTERNS, SEASONS, STYLES } from "@/lib/options";

export function ItemForm({ item }: { item: WardrobeItem }) {
  const [state, action] = useActionState(updateWardrobeItem, undefined);
  return (
    <>
      <form action={action} className="space-y-10">
        <input type="hidden" name="id" value={item.id} />
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          <Field label="Name" name="name" placeholder="e.g. Navy wool overcoat" defaultValue={item.name ?? ""} />
          <Field label="Brand" name="brand" defaultValue={item.brand ?? ""} />
          <Select label="Category" name="category" options={CATEGORIES} defaultValue={item.category} />
          <Select label="Season" name="season" options={SEASONS} defaultValue={item.season} />
        </div>
        <Choice label="Colour" name="colour" options={PALETTE.map((c) => ({ value: c.name, label: c.name, swatch: c.hex }))} defaultValue={item.colour} />
        <Choice label="Pattern" name="pattern" options={PATTERNS} defaultValue={item.pattern} />
        <Choice label="Style" name="style" options={STYLES} defaultValue={item.style} />
        <TextArea label="Notes" name="notes" placeholder="Fit, condition, what you wear it with…" defaultValue={item.notes ?? ""} />
        <div className="flex items-center gap-6">
          <SubmitButton pendingLabel="Saving">Save</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
      <form action={deleteWardrobeItem} className="rule mt-16 pt-6">
        <input type="hidden" name="id" value={item.id} />
        <button className="link text-[13px] text-muted hover:text-accent">Remove from wardrobe</button>
      </form>
    </>
  );
}
