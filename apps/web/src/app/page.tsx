import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Code2,
  Languages,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BRAND } from "@hw/shared";
import { Logo } from "@/components/brand/logo";
import { ChatPreview } from "@/components/marketing/chat-preview";
import { FeatureCard } from "@/components/marketing/feature-card";

const features = [
  {
    icon: Layers,
    title: "Multi-tenant by design",
    description:
      "Organizations, websites and chatbots are isolated at the application and database layers, with Row Level Security on every tenant-owned table.",
  },
  {
    icon: BookOpen,
    title: "Grounded in your knowledge",
    description:
      "Website pages, sitemaps, PDFs, FAQs and manual text become a retrieval-augmented knowledge base your assistant can cite.",
  },
  {
    icon: Code2,
    title: "One-snippet embed",
    description:
      "Drop a single async script tag on any site. The widget ships its own styles inside a Shadow DOM, so your page stays untouched.",
  },
  {
    icon: Languages,
    title: "Arabic and English",
    description:
      "Full RTL and LTR support across the embeddable widget and the dashboard, with per-chatbot language configuration.",
  },
  {
    icon: ShieldCheck,
    title: "Security first",
    description:
      "Server-side sessions, role-based authorization, SSRF-safe ingestion, strict validation and rate limiting are part of the foundation.",
  },
  {
    icon: BarChart3,
    title: "Usage you can see",
    description:
      "Conversations, messages, tokens and cost are tracked per organization and chatbot, with plan limits enforced from day one.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your organization",
    description: "Register, set up your workspace and add the websites you want to support.",
  },
  {
    number: "02",
    title: "Train your chatbot",
    description:
      "Point it at your pages, upload documents, or write FAQs. Ingestion runs as a background job with clear status reporting.",
  },
  {
    number: "03",
    title: "Embed it anywhere",
    description:
      "Copy one script tag into your site. Visitors get streaming, grounded answers in the language you configured.",
  },
];

const widgetSnippet = `<script
  src="https://cdn.${BRAND.domain}/widget.js"
  data-widget-id="YOUR_PUBLIC_WIDGET_ID"
  async
></script>`;

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-md px-2 py-1 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {children}
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative z-10 border-b border-line/60">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label={`${BRAND.name} home`}>
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-4 md:flex">
            <NavLink href="#features">Features</NavLink>
            <NavLink href="#how-it-works">How it works</NavLink>
            <NavLink href="#install">Install</NavLink>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm text-muted transition-colors hover:text-foreground sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Get started
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden />
          <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-16 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1 text-xs text-muted">
                <Sparkles className="size-3.5 text-accent" aria-hidden />
                Multi-tenant AI support platform
              </span>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Support that actually <span className="text-gradient">knows your business.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                HW Chatbot turns your websites, documents and FAQs into AI assistants that answer
                accurately - in Arabic or English - and embed anywhere with one snippet.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-medium text-brand-foreground shadow-lg shadow-brand/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Start building
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="#features"
                  className="inline-flex h-11 items-center rounded-xl border border-line bg-white/[0.03] px-5 text-sm font-medium text-foreground transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Explore the platform
                </Link>
              </div>
              <p className="mt-6 text-xs text-muted/80">
                Built with Next.js, Supabase and OpenAI - deployed on Vercel.
              </p>
            </div>
            <div className="animate-fade-up [animation-delay:120ms]">
              <ChatPreview />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="relative border-t border-line/60 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.18em] text-brand uppercase">
                Platform capabilities
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything a real deployment needs
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Not a demo wrapped in a chat bubble. Tenancy, retrieval, usage accounting and
                security are designed into the core.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <FeatureCard key={feature.title} {...feature} />
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-t border-line/60 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-6xl px-6">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-brand uppercase">
                  How it works
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  From raw content to a production assistant
                </h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
                  Every step is observable. Sources report processing status, failures can be
                  retried, and answers carry their retrieved context.
                </p>
              </div>
              <ol className="space-y-3">
                {steps.map((step) => (
                  <li
                    key={step.number}
                    className="flex gap-5 rounded-2xl border border-line bg-surface/60 p-6"
                  >
                    <span className="font-mono text-sm text-brand">{step.number}</span>
                    <div>
                      <h3 className="text-[15px] font-semibold tracking-tight">{step.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Install */}
        <section id="install" className="border-t border-line/60 py-20 sm:py-24">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-brand uppercase">Install</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                One snippet. Any website.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
                The embed loader is framework-agnostic: no React, no build step and no CSS conflicts
                on the host page. Your public widget ID identifies the chatbot - it is never a
                backend secret.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-muted">
                {[
                  "Works with any static or server-rendered site",
                  "Shadow DOM keeps host styles isolated",
                  "Streaming answers with a typing indicator",
                  "English LTR and Arabic RTL out of the box",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-surface/60 p-2">
              <div className="flex items-center gap-1.5 px-3 py-2">
                <span className="size-2.5 rounded-full bg-white/10" />
                <span className="size-2.5 rounded-full bg-white/10" />
                <span className="size-2.5 rounded-full bg-white/10" />
                <span className="ml-2 font-mono text-[11px] text-muted">index.html</span>
              </div>
              <pre className="overflow-x-auto rounded-xl bg-[#08080e] p-5 font-mono text-[12.5px] leading-relaxed text-[#c9c9dd]">
                <code>{widgetSnippet}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-line/60">
          <div className="mx-auto w-full max-w-6xl px-6 py-20">
            <div className="hero-glow relative overflow-hidden rounded-3xl border border-line bg-surface/50 px-6 py-14 text-center sm:px-12">
              <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Give every visitor an answer worth trusting
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted">
                Launch a multilingual support assistant on your site, and keep full control of the
                knowledge behind it.
              </p>
              <div className="mt-8 flex justify-center">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-medium text-brand-foreground shadow-lg shadow-brand/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Get started
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-xs text-muted">
              &copy; {new Date().getFullYear()} {BRAND.name}
            </span>
          </div>
          <div className="flex items-center gap-5 text-xs text-muted">
            <Link href="/api/health" className="transition-colors hover:text-foreground">
              System status
            </Link>
            <span>Made for the modern web</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
