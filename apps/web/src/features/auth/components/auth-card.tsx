export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
      <div className="mt-6">{children}</div>
      {footer ? (
        <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
