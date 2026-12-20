"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { createWorkspaceAction } from "../actions";
import { INITIAL_ONBOARDING_STATE } from "../types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(
    createWorkspaceAction,
    INITIAL_ONBOARDING_STATE,
  );
  const [organizationName, setOrganizationName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <Alert>{state.error}</Alert> : null}

      <section className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
        <h2 className="text-sm font-semibold tracking-tight">Workspace</h2>
        <p className="mt-1 text-xs text-muted">
          Your organization&apos;s home for websites, chatbots and team members.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Organization name" htmlFor="organizationName">
            <Input
              id="organizationName"
              name="organizationName"
              value={organizationName}
              onChange={(event) => {
                const value = event.target.value;
                setOrganizationName(value);
                if (!slugTouched) setSlug(slugify(value));
              }}
              placeholder="Acme Support"
              required
            />
          </Field>
          <Field
            label="Workspace URL"
            htmlFor="organizationSlug"
            hint="Lowercase letters, numbers and hyphens."
          >
            <Input
              id="organizationSlug"
              name="organizationSlug"
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(slugify(event.target.value));
              }}
              placeholder="acme-support"
              required
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
        <h2 className="text-sm font-semibold tracking-tight">First website</h2>
        <p className="mt-1 text-xs text-muted">The site where this chatbot will be embedded.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Website name" htmlFor="websiteName">
            <Input id="websiteName" name="websiteName" placeholder="Acme main site" required />
          </Field>
          <Field
            label="Domain"
            htmlFor="domain"
            hint="Hostname only, e.g. acme.com or support.acme.com."
          >
            <Input
              id="domain"
              name="domain"
              placeholder="acme.com"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
        <h2 className="text-sm font-semibold tracking-tight">First chatbot</h2>
        <p className="mt-1 text-xs text-muted">
          You can customize its look, behavior and knowledge at any time.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Chatbot name" htmlFor="chatbotName">
            <Input id="chatbotName" name="chatbotName" placeholder="Acme Assistant" required />
          </Field>
          <Field label="Default language" htmlFor="locale">
            <Select id="locale" name="locale" defaultValue="en">
              <option value="en">English (LTR)</option>
              <option value="ar">العربية (RTL)</option>
            </Select>
          </Field>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <Button type="submit" disabled={pending} className="min-w-40">
          {pending ? "Creating workspace..." : "Create workspace"}
        </Button>
      </div>
    </form>
  );
}
