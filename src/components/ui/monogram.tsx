import { initials } from "@/lib/format";

/** Stylist portrait placeholder: initials set large in the serif on the stylist's tone. Swap for photography. */
export function Monogram({ name, tone, className = "", size = "text-[40px]" }: { name: string; tone: string; className?: string; size?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`} style={{ background: tone }}>
      <span className={`display ${size} italic text-paper/95 select-none`}>{initials(name)}</span>
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 to-black/15" />
    </div>
  );
}
