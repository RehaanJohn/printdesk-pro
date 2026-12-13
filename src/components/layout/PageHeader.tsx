export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5 pb-5 border-b border-border">
      <div className="min-w-0">
        <h1 className="text-[22px] sm:text-2xl font-semibold tracking-[-0.02em] leading-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted-foreground mt-1.5 max-w-[72ch] leading-relaxed">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
