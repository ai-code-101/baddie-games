import Link from "next/link";

/** BNI-red mark: two linked rings, one per buddy. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`relative grid size-8 shrink-0 place-items-center rounded-[9px] bg-accent text-on-accent shadow-[0_6px_16px_-8px_rgb(207_32_48/0.7)] ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[18px]">
        <circle cx="8.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="15.5" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      </svg>
    </span>
  );
}

/** Mark plus name. `label` replaces the name where the page already shouts it. */
export function Wordmark({ href = "/", label }: { href?: string; label?: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex min-w-0 items-center gap-2.5" aria-label="The Buddy Games home">
      <Mark />
      {label ?? (
        <span className="font-display text-[clamp(0.7rem,3.4vw,0.95rem)] leading-none whitespace-nowrap uppercase">
          The Buddy <span className="text-accent">Games</span>
        </span>
      )}
    </Link>
  );
}
