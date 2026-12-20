/** Supported interface languages for the product and the chatbot widget. */
export const SUPPORTED_LOCALES = ["en", "ar"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export type Direction = "ltr" | "rtl";

/** Platform roles, ordered from most to least privileged. */
export const PLATFORM_ROLES = ["platform_admin"] as const;
export const ORGANIZATION_ROLES = [
  "organization_owner",
  "organization_admin",
  "organization_member",
] as const;

export const ALL_ROLES = [...PLATFORM_ROLES, ...ORGANIZATION_ROLES] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];
export type Role = (typeof ALL_ROLES)[number];

/** Lifecycle status shared by several tenant-owned resources. */
export const RESOURCE_STATUSES = ["active", "suspended", "archived"] as const;
export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];
