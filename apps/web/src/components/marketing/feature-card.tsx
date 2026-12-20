import type { LucideIcon } from "lucide-react";

export function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-2xl border border-line bg-surface/60 p-6 transition-colors hover:border-white/15 hover:bg-surface">
      <div className="mb-5 grid size-10 place-items-center rounded-xl border border-brand/25 bg-brand/10 text-brand transition-colors group-hover:text-accent">
        <Icon className="size-5" aria-hidden />
      </div>
      <h3 className="mb-2 text-[15px] font-semibold tracking-tight text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-muted">{description}</p>
    </div>
  );
}
