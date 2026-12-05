import Link from "next/link";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="Buddy Games home">
      <span className="relative grid size-8 place-items-center rounded-[9px] bg-accent text-on-accent shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_8px_24px_-8px_rgb(255_90_31/0.7)]">
        <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
          <circle cx="8.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="15.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        </svg>
      </span>
      <span className="font-display text-[1.35rem] leading-none font-extrabold tracking-[0.02em] uppercase">
        Buddy<span className="text-accent">Games</span>
      </span>
    </Link>
  );
}
