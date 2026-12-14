"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addWardrobeItems } from "@/server/actions/wardrobe";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/fields";

/** Choosing files submits immediately; there is nothing else to fill in. */
export function AddPieces() {
  const [state, action] = useActionState(addWardrobeItems, undefined);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(state);
  useEffect(() => {
    setShown(state);
    const t = setTimeout(() => setShown(undefined), 4000);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <form ref={form} className="flex flex-col items-end gap-3">
      <input
        ref={input}
        type="file"
        name="images"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={() => {
          if (!form.current) return;
          const fd = new FormData(form.current);
          start(() => action(fd));
          // reset after the FormData snapshot is taken
          setTimeout(() => input.current && (input.current.value = ""), 0);
        }}
      />
      <Button type="button" onClick={() => input.current?.click()} disabled={pending}>
        {pending ? (
          <>
            <span className="breathe inline-block size-1.5 rounded-full bg-current" /> Adding
          </>
        ) : (
          <>Add pieces <span className="text-[16px] leading-none">+</span></>
        )}
      </Button>
      <FormMessage state={shown} />
    </form>
  );
}
