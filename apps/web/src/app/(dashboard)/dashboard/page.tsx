import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, Globe, Layers } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

interface CountableRow {
  organization_id: string;
}

function countFor(rows: CountableRow[] | null, organizationId: string): number {
  return rows?.filter((row) => row.organization_id === organizationId).length ?? 0;
}

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();

  const [{ data: organizations }, { data: websites }, { data: chatbots }] = await Promise.all([
    supabase
      .from("organizations")
      .select("id, name, slug, status, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("websites").select("id, organization_id"),
    supabase.from("chatbots").select("id, organization_id"),
  ]);

  const orgs = organizations ?? [];
  const stats = [
    { label: "Workspaces", value: orgs.length, icon: Layers },
    { label: "Websites", value: websites?.length ?? 0, icon: Globe },
    { label: "Chatbots", value: chatbots?.length ?? 0, icon: Bot },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-muted">
            Your workspaces, websites and chatbots - all live data.
          </p>
        </div>
        <Link
          href="/onboarding"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-medium text-brand-foreground shadow-lg shadow-brand/20 transition hover:brightness-110"
        >
          New workspace
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-line bg-surface/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-wide text-muted uppercase">
                {label}
              </span>
              <Icon className="size-4 text-brand" aria-hidden />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="workspaces-heading">
        <h2 id="workspaces-heading" className="text-sm font-semibold tracking-tight">
          Workspaces
        </h2>

        {orgs.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface/40 p-10 text-center">
            <h3 className="text-base font-semibold">Create your first workspace</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              A workspace holds your websites, chatbots and knowledge. It takes a minute to set up.
            </p>
            <Link
              href="/onboarding"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-110"
            >
              Get started
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {orgs.map((org) => (
              <li
                key={org.id}
                className="rounded-2xl border border-line bg-surface/60 p-5 transition-colors hover:border-white/15"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{org.name}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-muted">{org.slug}</p>
                  </div>
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 capitalize">
                    {org.status}
                  </span>
                </div>
                <div className="mt-5 flex items-center gap-5 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="size-3.5" aria-hidden />
                    {countFor(websites, org.id)} websites
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Bot className="size-3.5" aria-hidden />
                    {countFor(chatbots, org.id)} chatbots
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
