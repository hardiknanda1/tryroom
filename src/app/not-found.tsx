import Link from "next/link";
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="label">404</p>
      <h1 className="display text-[88px]">Not <em className="text-muted">here.</em></h1>
      <Link href="/" className="link text-[14px]">Return home</Link>
    </div>
  );
}
