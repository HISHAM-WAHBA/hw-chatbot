import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { cn } from "@hw/shared";

const controlClasses =
  "h-10 w-full rounded-xl border border-line bg-black/25 px-3.5 text-sm text-foreground placeholder:text-muted/70 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-50";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClasses, className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlClasses, "appearance-none", className)} {...props}>
      {children}
    </select>
  );
}
