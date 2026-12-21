export function Panel({
  title,
  strap,
  children,
  className = "",
}: {
  title: string;
  strap?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_18px_50px_rgba(0,0,0,0.35)] ${className}`}
    >
      <div className="border-b border-line px-4 py-3 sm:px-5">
        <h2 className="font-headline text-sm uppercase text-ink sm:text-base">{title}</h2>
        {strap ? (
          <p className="mt-0.5 font-label text-[10px] uppercase tracking-[0.12em] text-muted">
            {strap}
          </p>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-5">{children}</div>
    </section>
  );
}