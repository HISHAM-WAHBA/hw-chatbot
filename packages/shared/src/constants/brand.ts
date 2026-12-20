/**
 * Platform-wide identity and branding constants.
 * Keep brand values in one place so web, widget and future emails stay consistent.
 */
export const BRAND = {
  name: "HW Chatbot",
  shortName: "HW",
  tagline: "AI support assistants for your website",
  domain: "hwchatbot.com",
  supportEmail: "support@hwchatbot.com",
  colors: {
    primary: "#6d5efc",
    primaryForeground: "#ffffff",
    accent: "#22d3ee",
    surface: "#0b0b12",
  },
} as const;

export const DEFAULT_LOCALE = "en" as const;
