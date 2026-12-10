// Why a signup was refused, and where the form says so (owner, 2026-11-27: no fake or throwaway
// addresses).
//
// The backend is the one that decides (remoteworldwidebackend services/signupEmailService.ts): the
// form's own emailProblem only catches an address that isn't finished yet, and a 10,000-domain list
// has no business in the browser. Two ways a refusal comes back:
// - POST /api/users/register answers 400 with `{ message, code }`. An `email_*` code is about the
//   address, so its message goes under the email field, like the form's own email hint, and leaves
//   when they type in it again. Anything else stays above the button, as before.
// - A Google or GitHub signup on a disposable address can't answer a fetch: the backend's Auth.js
//   sends the browser to /signup?error=oauth_email_disposable, and the page turns that into words.

export type RegisterRefusal = { emailMessage: string | null; formMessage: string | null };

/** The backend's words, here in case an answer arrives without them. No em dashes in UI copy. */
const EMAIL_FALLBACKS: Record<string, string> = {
  email_invalid: "Enter the full address, like you@example.com",
  email_disposable: "Please use a permanent email address.",
  email_no_mail: "That email address can't receive mail. Check the spelling or use another address.",
};

const DEFAULT_REFUSAL = "Could not create your account";

/** Own keys only, so a code like "constructor" maps to nothing. Not Object.hasOwn: Safari < 15.4. */
const owns = (table: Record<string, string>, key: string): boolean => Object.prototype.hasOwnProperty.call(table, key);

/** Where a refused register answer's message goes. */
export const registerRefusal = (payload: { message?: unknown; code?: unknown } | null): RegisterRefusal => {
  const message = typeof payload?.message === "string" && payload.message.trim() ? payload.message : null;
  const code = typeof payload?.code === "string" ? payload.code : null;
  if (code && owns(EMAIL_FALLBACKS, code)) return { emailMessage: message ?? EMAIL_FALLBACKS[code], formMessage: null };
  return { emailMessage: null, formMessage: message ?? DEFAULT_REFUSAL };
};

const PROVIDER_REFUSALS: Record<string, string> = {
  oauth_email_disposable: "That account uses a temporary email address. Please sign up with a permanent email address.",
};

/** The words for /signup?error=…, or null for an error this page doesn't know (shown as nothing). */
export const providerSignupError = (code: string | string[] | undefined): string | null =>
  typeof code === "string" && owns(PROVIDER_REFUSALS, code) ? PROVIDER_REFUSALS[code] : null;
