import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" aria-label="Dashboard home">
              <Logo />
            </Link>
            <nav aria-label="Dashboard" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/dashboard"
                className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-white/[0.04] hover:text-foreground"
              >
                Overview
              </Link>
              <Link
                href="/onboarding"
                className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-white/[0.04] hover:text-foreground"
              >
                New workspace
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[220px] truncate text-xs text-muted sm:block">
              {user.email}
            </span>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" className="h-9 px-3 text-xs">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
