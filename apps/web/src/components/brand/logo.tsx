import { BRAND, cn } from "@hw/shared";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-brand to-accent text-[11px] font-bold tracking-tight text-white shadow-lg shadow-brand/25"
      >
        {BRAND.shortName}
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-foreground">{BRAND.name}</span>
    </span>
  );
}
