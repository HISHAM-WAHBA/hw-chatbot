"use server";

import { redirect } from "next/navigation";
import { onboardingSchema } from "@hw/shared";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OnboardingActionState } from "./types";

export async function createWorkspaceAction(
  _prevState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Authentication is not configured on this deployment." };
  }

  const parsed = onboardingSchema.safeParse({
    organization: {
      name: formData.get("organizationName"),
      slug: formData.get("organizationSlug"),
    },
    website: {
      name: formData.get("websiteName"),
      domain: formData.get("domain"),
    },
    chatbot: {
      name: formData.get("chatbotName"),
      locale: formData.get("locale"),
    },
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Atomic organization + owner membership, verified by the database.
  const { data: organizationId, error: organizationError } = await supabase.rpc(
    "create_organization",
    {
      org_name: parsed.data.organization.name,
      org_slug: parsed.data.organization.slug,
    },
  );

  if (organizationError || !organizationId) {
    if (organizationError?.code === "23505") {
      return { error: "That workspace URL is already taken." };
    }
    return { error: "Could not create your workspace. Please try again." };
  }

  const { data: website, error: websiteError } = await supabase
    .from("websites")
    .insert({
      organization_id: organizationId,
      name: parsed.data.website.name,
      domain: parsed.data.website.domain,
    })
    .select("id")
    .single();

  if (websiteError || !website) {
    return {
      error:
        websiteError?.code === "23505"
          ? "That domain is already registered in this workspace."
          : "Could not add your website. Please try again.",
    };
  }

  const { error: chatbotError } = await supabase.from("chatbots").insert({
    organization_id: organizationId,
    website_id: website.id,
    name: parsed.data.chatbot.name,
    default_locale: parsed.data.chatbot.locale,
    public_widget_id: crypto.randomUUID(),
  });

  if (chatbotError) {
    return { error: "Could not create your chatbot. Please try again." };
  }

  redirect("/dashboard");
}
