"use client";
import { useActionState, useEffect, useState } from "react";
import type { Profile } from "@/server/db/schema";
import { savePortrait, saveProfile } from "@/server/actions/profile";
import { Section } from "@/components/ui/section";
import { Choice, Field, FormMessage, Select } from "@/components/ui/fields";
import { SubmitButton } from "@/components/ui/button";
import { ImagePicker } from "@/components/ui/image-picker";
import {
  BODY_SHAPES, COLOUR_SEASONS, FACE_SHAPES, FITS, OCCASIONS, PALETTE, SKIN_TONES, STYLES, UNDERTONES,
} from "@/lib/options";

const colourOpts = PALETTE.map((c) => ({ value: c.name, label: c.name, swatch: c.hex }));

export function ProfileForm({ profile: p }: { profile: Profile | null }) {
  const [state, action] = useActionState(saveProfile, undefined);
  const [dirty, setDirty] = useState(false);
  const [shown, setShown] = useState(state);
  useEffect(() => {
    setShown(state);
    if (state?.ok) setDirty(false);
    const t = setTimeout(() => setShown(undefined), 3000);
    return () => clearTimeout(t);
  }, [state]);
  const m = p?.measurements ?? {};
  const s = p?.sizes ?? {};

  return (
    <form action={action} onChange={() => setDirty(true)} onClick={(e) => (e.target as HTMLElement).closest("button[type=button]") && setDirty(true)}>
      <Section index="01" title="Body" description="Measured in centimetres and kilograms. Measure over light clothing.">
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          <Field label="Height" name="heightCm" type="number" inputMode="decimal" step="0.1" suffix="cm" defaultValue={p?.heightCm ?? ""} />
          <Field label="Weight" name="weightKg" type="number" inputMode="decimal" step="0.1" suffix="kg" defaultValue={p?.weightKg ?? ""} />
          <Field label="Chest / bust" name="chest" type="number" inputMode="decimal" step="0.5" suffix="cm" defaultValue={m.chest ?? ""} />
          <Field label="Waist" name="waist" type="number" inputMode="decimal" step="0.5" suffix="cm" defaultValue={m.waist ?? ""} />
          <Field label="Hips" name="hips" type="number" inputMode="decimal" step="0.5" suffix="cm" defaultValue={m.hips ?? ""} />
          <Field label="Shoulders" name="shoulders" type="number" inputMode="decimal" step="0.5" suffix="cm" defaultValue={m.shoulders ?? ""} />
          <Field label="Inseam" name="inseam" type="number" inputMode="decimal" step="0.5" suffix="cm" defaultValue={m.inseam ?? ""} />
        </div>
        <div className="mt-14">
          <Choice label="Body shape" name="bodyShape" options={BODY_SHAPES} defaultValue={p?.bodyShape} layout="list" />
        </div>
      </Section>

      <Section index="02" title="Face & colouring" description="Colour season is optional. If you don't know it, a stylist can determine it with you.">
        <div className="space-y-12">
          <Choice label="Face shape" name="faceShape" options={FACE_SHAPES} defaultValue={p?.faceShape} />
          <Choice label="Skin tone" name="skinTone" options={SKIN_TONES} defaultValue={p?.skinTone} />
          <Choice label="Undertone" name="undertone" options={UNDERTONES} defaultValue={p?.undertone} />
          <div className="max-w-sm">
            <Select label="Colour season" name="colourSeason" options={COLOUR_SEASONS} defaultValue={p?.colourSeason} placeholder="Not sure" />
          </div>
        </div>
      </Section>

      <Section index="03" title="Style" description="Choose as many as feel like you. These shape every recommendation.">
        <div className="space-y-12">
          <Choice label="Aesthetic" name="styles" options={STYLES} defaultValue={p?.styles} multiple />
          <Choice label="Preferred fit" name="fit" options={FITS} defaultValue={p?.fit} />
          <Choice label="Dressing for" name="occasions" options={OCCASIONS} defaultValue={p?.occasions} multiple />
          <Choice label="Colours you love" name="favouriteColours" options={colourOpts} defaultValue={p?.favouriteColours} multiple />
          <Choice label="Colours you avoid" name="avoidColours" options={colourOpts} defaultValue={p?.avoidColours} multiple />
          <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            <Field label="Brands you wear" name="brands" placeholder="e.g. COS, Toteme, Uniqlo U" defaultValue={p?.brands ?? ""} />
            <Field label="Typical spend per piece" name="budget" placeholder="e.g. £80–200" defaultValue={p?.budget ?? ""} />
          </div>
        </div>
      </Section>

      <Section index="04" title="Sizes" description="As you usually buy them. Use whatever system the label uses.">
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-3">
          <Field label="Tops" name="size_tops" placeholder="M" defaultValue={s.tops ?? ""} />
          <Field label="Bottoms" name="size_bottoms" placeholder="30 / 32" defaultValue={s.bottoms ?? ""} />
          <Field label="Dresses" name="size_dresses" placeholder="UK 10" defaultValue={s.dresses ?? ""} />
          <Field label="Outerwear" name="size_outerwear" placeholder="M" defaultValue={s.outerwear ?? ""} />
          <Field label="Shoes" name="size_shoes" placeholder="EU 42" defaultValue={s.shoes ?? ""} />
        </div>
      </Section>

      <div className={`sticky bottom-0 z-30 -mx-6 transition-transform duration-500 ease-out-soft md:-mx-10 ${dirty || shown ? "translate-y-0" : "translate-y-full"}`}>
        <div className="rule flex items-center justify-end gap-6 bg-paper/90 px-6 py-4 backdrop-blur-md md:px-10">
          <FormMessage state={shown} />
          <SubmitButton pendingLabel="Saving">Save profile</SubmitButton>
        </div>
      </div>
    </form>
  );
}

export function PortraitForm({ url }: { url: string | null }) {
  const [state, action] = useActionState(savePortrait, undefined);
  const [hasFile, setHasFile] = useState(false);
  return (
    <form action={action}>
      <Section
        index="05"
        title="Portrait"
        description="A full-length photo, facing the camera, in fitted clothing and even light. Used only for virtual try-on."
      >
        <div className="grid gap-10 sm:grid-cols-2">
          <ImagePicker name="portrait" initialUrl={url} prompt="Full-length photo" onChange={setHasFile} />
          <div className="flex flex-col justify-end gap-5">
            <ul className="space-y-3 text-[14px] text-ink-2">
              <li>Stand straight, arms slightly away from the body.</li>
              <li>Plain background, head to toe in frame.</li>
              <li>Natural daylight, no filters.</li>
            </ul>
            <FormMessage state={state?.error ? state : state?.ok ? { message: "Portrait saved" } : undefined} />
            <div>
              <SubmitButton pendingLabel="Uploading" disabled={!hasFile}>
                {url ? "Replace portrait" : "Save portrait"}
              </SubmitButton>
            </div>
          </div>
        </div>
      </Section>
    </form>
  );
}
