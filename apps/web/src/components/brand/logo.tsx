import { BRAND, cn } from "@hw/shared";

/**
 * HW Chatbot brand mark: a chat bubble with a robot face and antenna,
 * inspired by the ATOM robot identity, on the HW blue-to-cyan gradient.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        className="size-8 shrink-0"
        role="img"
        aria-label={`${BRAND.name} logo`}
      >
        <defs>
          <linearGradient id="hw-logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={BRAND.colors.primary} />
            <stop offset="100%" stopColor={BRAND.colors.accent} />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#hw-logo-gradient)" />
        <path
          d="M9.2 12h13.6a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7h-6.7L11.6 25v-2.5H9.2a1.7 1.7 0 0 1-1.7-1.7v-7.1A1.7 1.7 0 0 1 9.2 12Z"
          fill="#ffffff"
        />
        <circle cx="13" cy="17.3" r="1.5" fill="#08101c" />
        <circle cx="19" cy="17.3" r="1.5" fill="#08101c" />
        <path d="M16 12V9.6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="16" cy="8.4" r="1.5" fill="#ffffff" />
      </svg>
      <span className="bg-linear-to-r from-accent to-brand-2 bg-clip-text text-[15px] font-semibold tracking-tight text-transparent">
        {BRAND.name}
      </span>
    </span>
  );
}
