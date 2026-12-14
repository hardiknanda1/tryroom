"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A tonal plate that becomes the image once chosen. Drag-and-drop or click.
 */
export function ImagePicker({
  name,
  prompt = "Add a photograph",
  hint = "JPG, PNG or WebP · up to 10 MB",
  aspect = "aspect-[3/4]",
  initialUrl,
  required,
  onChange,
}: {
  name: string;
  prompt?: string;
  hint?: string;
  aspect?: string;
  initialUrl?: string | null;
  required?: boolean;
  onChange?: (hasFile: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(initialUrl ?? null);
  const [over, setOver] = useState(false);

  useEffect(() => () => { if (url?.startsWith("blob:")) URL.revokeObjectURL(url); }, [url]);

  const set = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setUrl(URL.createObjectURL(f));
    onChange?.(true);
  };

  return (
    <div
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (input.current && e.dataTransfer.files.length) {
          input.current.files = e.dataTransfer.files;
          set(e.dataTransfer.files);
        }
      }}
      className={`group relative ${aspect} w-full cursor-pointer overflow-hidden bg-paper-2 transition-colors duration-500 ${over ? "bg-paper-3" : "hover:bg-paper-3/70"}`}
    >
      <input
        ref={input}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp,image/avif"
        required={required && !initialUrl}
        className="sr-only"
        onChange={(e) => set(e.target.files)}
      />
      {url ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
          <span className="absolute bottom-4 left-4 bg-paper/90 px-3 py-1.5 text-[12px] opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
            Replace
          </span>
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-muted transition-transform duration-500 group-hover:-translate-y-1">
            <path d="M14 20V6M8 12l6-6 6 6M4 22h20" stroke="currentColor" strokeWidth="1" />
          </svg>
          <span className="display text-[28px]">{prompt}</span>
          <span className="text-[12.5px] text-muted">{hint}</span>
        </div>
      )}
    </div>
  );
}
