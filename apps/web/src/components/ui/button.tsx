import type { ButtonHTMLAttributes } from "react";
import { cn } from "@hw/shared";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-brand-foreground shadow-lg shadow-brand/20 hover:brightness-110",
  secondary: "border border-line bg-white/[0.03] text-foreground hover:bg-white/[0.06]",
  ghost: "text-muted hover:bg-white/[0.05] hover:text-foreground",
};

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
