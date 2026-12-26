import AccountLayout from "@/app/components/auth/AccountLayout";
import SignupForm from "@/app/components/auth/SignupForm";
import PromptOpened from "@/app/components/auth/PromptOpened";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { safeNext } from "@/app/lib/next-url";
import { providerSignupError } from "@/app/lib/auth/signup-error";

export const metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string; via?: string; error?: string | string[] }> }) {
  const { next: asked, error, via } = await searchParams;
  const authenticated = await auth();
  if (authenticated?.user) {
    // Already signed in: where they asked, else home, as before — setup is for new accounts.
    redirect(safeNext(asked));
  }
  // A new account goes back where it came from, else home (owner, 2026-10-01: for now, not setup
  // at ONBOARDING_PATH). The dashboard's banner still nudges setup, and its layout sends an
  // unconfirmed account to /verify-email on the way in.
  const next = safeNext(asked);
  return (
    <AccountLayout signup>
      <div className="w-full max-w-md">
        {/* ?error= is where the backend sends a Google or GitHub signup it refused (a disposable address). */}
        <PromptOpened via={via} />
        <SignupForm initialError={providerSignupError(error)} oauthCallbackUrl={next} />
      </div>
    </AccountLayout>
  );
}
