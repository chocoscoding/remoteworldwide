// What the signup form says when the backend refuses an address (app/lib/auth/signup-error.ts).
//
//   npm test        (node --test --experimental-strip-types tests/)
//
// Owner, 2026-11-27: no accounts on fake or throwaway addresses. The backend decides
// (remoteworldwidebackend services/signupEmailService.ts) and answers the register call with
// `{ message, code }`; a Google or GitHub signup it refuses comes back to /signup?error=….

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const { registerRefusal, providerSignupError } = await import("../app/lib/auth/signup-error.ts");

const DISPOSABLE = "Please use a permanent email address.";

describe("registerRefusal", () => {
  it("puts a disposable address's refusal under the email field, in the backend's words", () => {
    assert.deepEqual(registerRefusal({ success: false, code: "email_disposable", message: DISPOSABLE }), {
      emailMessage: DISPOSABLE,
      formMessage: null,
    });
  });

  it("puts a malformed address and a domain without mail there too", () => {
    assert.deepEqual(registerRefusal({ code: "email_invalid", message: "A valid email is required" }), {
      emailMessage: "A valid email is required",
      formMessage: null,
    });
    const noMail = registerRefusal({ code: "email_no_mail", message: "That email address can't receive mail. Check the spelling or use another address." });
    assert.match(noMail.emailMessage, /can't receive mail/);
    assert.equal(noMail.formMessage, null);
  });

  it("has words of its own when an email refusal arrives without a message", () => {
    assert.equal(registerRefusal({ code: "email_disposable" }).emailMessage, DISPOSABLE);
    assert.equal(registerRefusal({ code: "email_no_mail", message: "  " }).emailMessage.length > 0, true);
    assert.equal(registerRefusal({ code: "email_invalid" }).emailMessage, "Enter the full address, like you@example.com");
  });

  it("keeps every other refusal above the button, as before", () => {
    assert.deepEqual(registerRefusal({ success: false, message: "An account with this email already exists" }), {
      emailMessage: null,
      formMessage: "An account with this email already exists",
    });
    assert.deepEqual(registerRefusal({ message: "Password must be at least 8 characters" }), {
      emailMessage: null,
      formMessage: "Password must be at least 8 characters",
    });
    assert.deepEqual(registerRefusal(null), { emailMessage: null, formMessage: "Could not create your account" });
  });

  it("treats an unknown or inherited code as no code", () => {
    assert.deepEqual(registerRefusal({ code: "constructor" }), { emailMessage: null, formMessage: "Could not create your account" });
    assert.deepEqual(registerRefusal({ code: "something_new", message: "Nope" }), { emailMessage: null, formMessage: "Nope" });
  });
});

describe("providerSignupError", () => {
  it("explains a refused Google or GitHub signup on a disposable address", () => {
    const message = providerSignupError("oauth_email_disposable");
    assert.match(message, /temporary email address/);
    assert.match(message, /permanent email address/);
  });

  it("says nothing for anything else, so a hand-typed ?error= can't put words on the page", () => {
    assert.equal(providerSignupError(undefined), null);
    assert.equal(providerSignupError(""), null);
    assert.equal(providerSignupError("AccessDenied"), null);
    assert.equal(providerSignupError("toString"), null);
    assert.equal(providerSignupError(["oauth_email_disposable", "x"]), null);
  });
});

describe("the copy", () => {
  it("has no em dashes", () => {
    const source = readFileSync(new URL("../app/lib/auth/signup-error.ts", import.meta.url), "utf8");
    assert.doesNotMatch(source, /—/);
  });
});

describe("the wiring", () => {
  const form = readFileSync(new URL("../app/components/auth/SignupForm.tsx", import.meta.url), "utf8");
  const page = readFileSync(new URL("../app/(pages)/(general)/signup/page.tsx", import.meta.url), "utf8");

  it("routes a refused register call through registerRefusal and clears the email's refusal as they type", () => {
    assert.match(form, /registerRefusal\(payload\)/);
    assert.match(form, /setEmailRefused\(null\)/);
  });

  it("hands the signup page's ?error= to the form", () => {
    assert.match(page, /initialError=\{providerSignupError\(error\)\}/);
  });
});
