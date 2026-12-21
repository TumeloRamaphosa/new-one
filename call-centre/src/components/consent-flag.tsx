export function ConsentFlag({ granted }: { granted: boolean }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
        granted
          ? "border-accent/40 bg-accent/10"
          : "border-danger/50 bg-danger/10"
      }`}
      role="status"
    >
      <span
        className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
          granted ? "bg-accent" : "bg-danger"
        }`}
        aria-hidden
      />
      <div>
        <p className="font-label text-[10px] uppercase tracking-[0.14em] text-muted">
          Consent to record
        </p>
        <p className="font-headline text-sm text-ink">
          {granted ? "On file for this call" : "Not granted — listen-only metadata"}
        </p>
      </div>
    </div>
  );
}