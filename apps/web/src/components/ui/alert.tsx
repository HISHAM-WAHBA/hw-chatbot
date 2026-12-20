import { cn } from "@hw/shared";

export type AlertVariant = "error" | "success" | "info";

const styles: Record<AlertVariant, string> = {
  error: "border-red-500/25 bg-red-500/10 text-red-200",
  success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-200",
  info: "border-line bg-white/[0.03] text-muted",
};

export function Alert({
  variant = "error",
  className,
  children,
}: {
  variant?: AlertVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-3.5 py-2.5 text-sm", styles[variant], className)}
    >
      {children}
    </div>
  );
}
