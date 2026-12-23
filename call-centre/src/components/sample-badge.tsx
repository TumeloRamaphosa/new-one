export function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-accent/50 bg-accent/15 px-2.5 py-0.5 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-accent ${className}`}
    >
      Sample data
    </span>
  );
}