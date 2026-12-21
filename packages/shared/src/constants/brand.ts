/**
 * Platform-wide identity and branding constants.
 * Palette derived from the owner's personal brand (hishamwahba.zya.me design system).
 */
export const BRAND = {
  name: "HW Chatbot",
  shortName: "HW",
  tagline: "AI support assistants for your website",
  domain: "hwchatbot.com",
  supportEmail: "support@hwchatbot.com",
  colors: {
    primary: "#007bff",
    secondary: "#4361ee",
    accent: "#4cc9f0",
    primaryForeground: "#ffffff",
    surface: "#060a12",
    surfaceElevated: "#0b0f14",
    text: "#f5f7fa",
    textMuted: "#94a3b8",
  },
} as const;

export const DEFAULT_LOCALE = "en" as const;
