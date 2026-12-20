import { Bot, FileText, Send } from "lucide-react";

/**
 * Decorative product preview used in the marketing hero.
 * It intentionally renders no interactive controls.
 */
export function ChatPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="absolute -inset-8 rounded-[2rem] bg-brand/15 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-2xl shadow-black/60 backdrop-blur">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-white">
            <Bot className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">HW Assistant</p>
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Online - replies instantly
            </p>
          </div>
        </div>

        <div className="space-y-3 px-4 py-5 text-[13px] leading-relaxed">
          <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-3.5 py-2.5 text-foreground/90">
            Hi! I&apos;m the HW assistant for this site. Ask me about pricing, shipping or setup.
          </div>

          <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-md bg-brand px-3.5 py-2.5 text-brand-foreground">
            Do you ship internationally?
          </div>

          <div className="max-w-[90%] space-y-2.5 rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-3.5 py-2.5 text-foreground/90">
            <p>
              Yes - we ship to 40+ countries. Standard delivery takes 5-9 business days, and returns
              are free within 30 days.
            </p>
            <div className="flex items-center gap-1.5 rounded-lg border border-line bg-black/20 px-2 py-1.5 text-[11px] text-muted">
              <FileText className="size-3 shrink-0 text-accent" />
              <span className="truncate">Source: shipping-policy.pdf</span>
            </div>
          </div>

          <div className="flex w-fit items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-3.5 py-3">
            <span className="typing-dot size-1.5 rounded-full bg-muted" />
            <span className="typing-dot size-1.5 rounded-full bg-muted" />
            <span className="typing-dot size-1.5 rounded-full bg-muted" />
          </div>
        </div>

        <div className="p-3">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-black/25 py-2 pl-3.5 pr-2 text-[13px] text-muted">
            <span className="flex-1">Ask anything...</span>
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground">
              <Send className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
