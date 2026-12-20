import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Liveness probe for the web application.
 * Intentionally dependency-free: it must answer even when downstream services are degraded.
 */
export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "hw-chatbot-web",
      version: "0.1.0",
      environment: process.env.NODE_ENV ?? "unknown",
      timestamp: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
