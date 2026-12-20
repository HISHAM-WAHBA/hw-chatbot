import { z } from "zod";

/** Normalized email address. Length capped to the practical RFC limit. */
export const emailSchema = z.email().trim().toLowerCase().max(254);

/**
 * Supabase hashes passwords with bcrypt, which ignores bytes past 72.
 * Enforce the same limit so users are never silently truncated.
 */
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").max(72),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const organizationSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens."),
});

/** Hostname only: no scheme, path, port or spaces. */
export const domainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Domain is too short.")
  .max(253)
  .regex(
    /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/,
    "Enter a domain like example.com (no https:// or path).",
  )
  .refine((value) => !value.includes(".."), "Domain cannot contain consecutive dots.");

export const websiteSchema = z.object({
  name: z.string().trim().min(1, "Website name is required.").max(120),
  domain: domainSchema,
});

export const chatbotSchema = z.object({
  name: z.string().trim().min(1, "Chatbot name is required.").max(80),
  locale: z.enum(["en", "ar"]),
});

/** Full first-run onboarding: organization, first website and first chatbot. */
export const onboardingSchema = z.object({
  organization: organizationSchema,
  website: websiteSchema,
  chatbot: chatbotSchema,
});
