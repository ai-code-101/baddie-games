export function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="px-6 whitespace-nowrap">{t}</span>
          <span className="text-accent" aria-hidden>
            ✦
          </span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`relative flex overflow-hidden ${className}`} aria-hidden>
      <div className="flex animate-marquee">
        {row}
        {row}
      </div>
    </div>
  );
}
