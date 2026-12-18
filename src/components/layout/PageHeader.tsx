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
    <header className="pd-page-header">
      <div className="min-w-0">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="pd-page-actions">{actions}</div>}
      <svg
        aria-hidden
        width="9"
        height="9"
        viewBox="0 0 9 9"
        fill="none"
        className="pointer-events-none absolute -bottom-[5px] left-[4.35rem] text-primary"
      >
        <polygon points="4.5,0.75 8.25,4.5 4.5,8.25 0.75,4.5" fill="var(--background)" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </header>
  );
}
