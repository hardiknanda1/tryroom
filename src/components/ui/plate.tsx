/* eslint-disable @next/next/no-img-element */
/** An image on a tonal ground. The default frame for garments and portraits. */
export function Plate({
  src,
  alt = "",
  aspect = "aspect-[3/4]",
  className = "",
  fit = "cover",
}: {
  src: string;
  alt?: string;
  aspect?: string;
  className?: string;
  fit?: "cover" | "contain";
}) {
  return (
    <div className={`relative overflow-hidden bg-paper-2 ${aspect} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`absolute inset-0 size-full transition-transform duration-[1.2s] ease-out-soft ${fit === "cover" ? "object-cover" : "object-contain p-[8%]"}`}
      />
    </div>
  );
}
