/**
 * Code-only book-shelf composition from the LibTrack Create Account screen.
 * Shared by the landing hero, sign-in panel and registration panel so the
 * shelf artwork remains consistent without bitmap assets.
 */
export function BookshelfArt({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="flex h-36 items-end gap-2.5">
        <div className="flex h-32 w-10 flex-col justify-between rounded-t-lg border border-pine-mist/10 bg-pine-soft p-2">
          <span className="h-0.5 w-full bg-mist-muted/30" />
          <span className="h-0.5 w-4 bg-mist-muted/30" />
        </div>
        <div className="flex h-36 w-12 flex-col justify-between rounded-t-lg bg-burnt-sienna p-2.5">
          <span className="h-0.5 w-full bg-warm-surface/40" />
          <span className="h-0.5 w-full bg-warm-surface/40" />
        </div>
        <div className="flex h-24 w-8 flex-col justify-start rounded-t-lg bg-ochre-thread p-2">
          <span className="h-0.5 w-full bg-pine-night/30" />
        </div>
        <div className="flex h-28 w-11 flex-col justify-between rounded-t-lg bg-sage-wash p-2">
          <span className="h-0.5 w-full bg-pine-night/25" />
          <span className="h-0.5 w-5 bg-pine-night/25" />
        </div>
        <div className="ml-1 flex h-32 w-9 origin-bottom rotate-6 flex-col justify-between rounded-t-lg border border-pine-mist/15 bg-pine-soft p-2">
          <span className="h-0.5 w-full bg-ochre-thread/60" />
          <span className="h-0.5 w-3 bg-mist-muted/30" />
        </div>
      </div>
      <div className="h-px w-full bg-pine-mist/25" />
    </div>
  );
}
