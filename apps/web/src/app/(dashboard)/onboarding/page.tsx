import type { Metadata } from "next";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";

export const metadata: Metadata = { title: "Create a workspace" };

export default function OnboardingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Create a workspace</h1>
        <p className="mt-1 text-sm text-muted">
          Set up your organization, first website and first chatbot in one step.
        </p>
      </div>
      <OnboardingForm />
    </div>
  );
}
