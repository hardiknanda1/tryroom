"use client";
import Link from "next/link";
import { useFormStatus } from "react-dom";

const base =
  "inline-flex items-center justify-center gap-3 rounded-full text-[13px] tracking-[0.06em] transition-all duration-300 ease-out-soft disabled:pointer-events-none disabled:opacity-40";

const variants = {
  solid: "bg-ink px-7 py-3.5 text-paper hover:bg-ink-2",
  ghost: "px-0 py-2 text-ink hover:gap-4",
  outline: "px-7 py-3.5 text-ink shadow-[inset_0_0_0_1px_var(--color-ink)] hover:bg-ink hover:text-paper",
};

type Variant = keyof typeof variants;

export function Button({
  variant = "solid",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  href,
  variant = "solid",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = "solid",
  className = "",
  disabled,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: Variant;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className={className} disabled={pending || disabled} aria-busy={pending}>
      {pending ? (
        <>
          <span className="breathe inline-block size-1.5 rounded-full bg-current" />
          {pendingLabel ?? "Working"}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export const Arrow = ({ className = "" }: { className?: string }) => (
  <svg width="18" height="10" viewBox="0 0 18 10" fill="none" className={className} aria-hidden>
    <path d="M0 5h16.5M12.5 1l4 4-4 4" stroke="currentColor" strokeWidth="1" />
  </svg>
);
