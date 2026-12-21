import { DEFAULT_LOCALE, type Locale } from "@hw/shared";

export type WidgetPosition = "bottom-right" | "bottom-left";

export interface WidgetOptions {
  /** Public widget identifier. Never a secret, but always validated by the backend. */
  widgetId: string;
  title?: string;
  welcomeMessage?: string;
  placeholder?: string;
  primaryColor?: string;
  locale?: Locale;
  position?: WidgetPosition;
  suggestedQuestions?: string[];
}

interface WidgetCopy {
  title: string;
  welcome: string;
  placeholder: string;
  suggested: string[];
  offline: string;
  error: string;
}

const COPY: Record<Locale, WidgetCopy> = {
  en: {
    title: "HW Assistant",
    welcome: "Hi! How can I help you today?",
    placeholder: "Type your message...",
    suggested: ["What can you help me with?", "How do I get started?"],
    offline: "The assistant is offline right now.",
    error: "Something went wrong. Please try again.",
  },
  ar: {
    title: "مساعد HW",
    welcome: "مرحباً! كيف يمكنني مساعدتك اليوم؟",
    placeholder: "اكتب رسالتك...",
    suggested: ["بماذا يمكنك مساعدتي؟", "كيف أبدأ؟"],
    offline: "المساعد غير متاح حالياً.",
    error: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
  },
};

export interface ResolvedWidgetOptions {
  widgetId: string;
  title: string;
  welcomeMessage: string;
  placeholder: string;
  primaryColor: string;
  locale: Locale;
  position: WidgetPosition;
  suggestedQuestions: string[];
  copy: WidgetCopy;
}

export function resolveWidgetOptions(options: WidgetOptions): ResolvedWidgetOptions {
  const locale = options.locale ?? DEFAULT_LOCALE;
  const copy = COPY[locale];

  return {
    widgetId: options.widgetId,
    title: options.title ?? copy.title,
    welcomeMessage: options.welcomeMessage ?? copy.welcome,
    placeholder: options.placeholder ?? copy.placeholder,
    primaryColor: options.primaryColor ?? "#007bff",
    locale,
    position: options.position ?? "bottom-right",
    suggestedQuestions: options.suggestedQuestions ?? copy.suggested,
    copy,
  };
}
