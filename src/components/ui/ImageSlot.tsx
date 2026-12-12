import { ImagePlus } from "lucide-react";

interface ImageSlotProps {
  slotId: string;
  filename: string;
  aspectClass: string;
  recommendedSize: string;
  subject: string;
  mood: string;
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
}

export function ImageSlot({
  slotId,
  filename,
  aspectClass,
  recommendedSize,
  subject,
  mood,
  src,
  alt,
  width,
  height,
  priority = false,
  className = "",
}: ImageSlotProps) {
  if (src) {
    return (
      <figure className={`overflow-hidden rounded-xl border border-line bg-subtle ${className}`}>
        <img
          src={src}
          alt={alt || subject}
          width={width}
          height={height}
          loading={priority ? undefined : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          className={`w-full object-cover ${aspectClass}`}
        />
      </figure>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line-strong bg-subtle/60 p-4 sm:p-5 text-center ${aspectClass} min-h-fit ${className}`}
      aria-label={`Image placeholder ${slotId}: ${subject}`}
    >
      {/* Editorial corner registration marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l-2 border-t-2 border-signal/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r-2 border-t-2 border-signal/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-signal/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b-2 border-r-2 border-signal/60"
      />

      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-signal">
        <ImagePlus className="h-5 w-5" aria-hidden="true" />
      </div>

      <span className="mt-3 rounded-md border border-line bg-surface px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
        IMAGE SLOT {slotId} · {recommendedSize}
      </span>

      <p className="mt-2.5 max-w-md font-display text-base font-bold text-ink">{subject}</p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-secondary">{mood}</p>

      <code className="mt-3 rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-ink-muted">
        public/images/{filename}
      </code>
    </div>
  );
}
