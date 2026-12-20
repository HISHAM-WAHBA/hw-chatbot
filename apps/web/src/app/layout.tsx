import type { Metadata } from "next";
import { BRAND } from "@hw/shared";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${BRAND.domain}`),
  title: {
    default: `${BRAND.name} - ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "HW Chatbot is a multi-tenant AI support platform. Train a chatbot on your own content and embed it on any website with one snippet.",
  applicationName: BRAND.name,
  openGraph: {
    title: `${BRAND.name} - ${BRAND.tagline}`,
    description:
      "Multi-tenant AI support assistants trained on your knowledge base, embeddable anywhere.",
    siteName: BRAND.name,
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
