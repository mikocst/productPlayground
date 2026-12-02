// The hardcoded subject being tuned. Tokens only; no motion of its own.

export function NotificationCard() {
  return (
    <div className="w-full max-w-64 rounded-xl text-left border border-border bg-card p-3 shadow-sm">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className="mt-0.5 h-8 w-8 shrink-0 rounded-full bg-primary" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">Build finished</p>
          <p className="truncate text-xs text-muted-foreground">Preview is ready to share.</p>
        </div>
      </div>
    </div>
  );
}
