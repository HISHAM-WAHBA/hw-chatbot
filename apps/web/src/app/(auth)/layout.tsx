import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden />
      <div className="grid-pattern pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex" aria-label="HW Chatbot home">
          <Logo />
        </Link>
        {children}
      </div>
    </div>
  );
}
