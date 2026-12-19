// Inbox replies (2026-12-19): the marks a reply may carry, read here the way the backend formats the
// mail it sends (remoteworldwidebackend tests/mail/replyFormat.test.ts checks the HTML side), and the
// Outreach overview calling mail credits "goals reached", never upgrades.
//
//   npm test        (node --test --experimental-strip-types tests/)

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { hasReplyMarks, replyBlocks, replyPieces } from "../app/lib/mail/replyMarks.ts";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");

describe("inbox reply marks", () => {
  it("splits paragraphs on blank lines and makes lists from - and 1. lines", () => {
    assert.deepEqual(replyBlocks("Hi Ana,\n\nTwo things:\n- one\n* two\n\n1. first\n2) second\nThanks"), [
      { kind: "p", lines: ["Hi Ana,"] },
      { kind: "p", lines: ["Two things:"] },
      { kind: "ul", items: ["one", "two"] },
      { kind: "ol", items: ["first", "second"] },
      { kind: "p", lines: ["Thanks"] },
    ]);
  });

  it("reads bold, italic, markdown links and bare links", () => {
    assert.deepEqual(replyPieces("**Pro** is _the_ one, see *pricing* at [our page](https://x.io/p) or https://x.io/a."), [
      { kind: "strong", text: "Pro" },
      { kind: "text", text: " is " },
      { kind: "em", text: "the" },
      { kind: "text", text: " one, see " },
      { kind: "em", text: "pricing" },
      { kind: "text", text: " at " },
      { kind: "link", href: "https://x.io/p", pieces: [{ kind: "text", text: "our page" }] },
      { kind: "text", text: " or " },
      { kind: "link", href: "https://x.io/a", pieces: [{ kind: "text", text: "https://x.io/a" }] },
      { kind: "text", text: "." },
    ]);
  });

  it("leaves unsafe links, snake_case and sums as typed", () => {
    assert.deepEqual(replyPieces("[x](javascript:alert(1)) a_b_c 2*3*4"), [{ kind: "text", text: "[x](javascript:alert(1)) a_b_c 2*3*4" }]);
    assert.equal(hasReplyMarks("Plain thanks, Theo"), false);
    assert.equal(hasReplyMarks("- a list"), true);
  });

  it("the reply box no longer says plain text, and sent replies show formatted", () => {
    const actions = read("app/(pages)/(admin)/heroshima/(fulladmin)/outreach/inbox/[id]/ThreadActions.tsx");
    assert.doesNotMatch(actions, /plain text/i);
    assert.match(actions, /aria-label="Bold"/);
    assert.match(read("app/(pages)/(admin)/heroshima/(fulladmin)/outreach/inbox/[id]/page.tsx"), /m\.text && out \? \(\s*<ReplyText text=\{m\.text\} \/>/);
  });
});

describe("Outreach goal wording", () => {
  it("calls credited mail goals 'goals reached', not upgrades", () => {
    const files = ["app/components/mail/overview/metrics.ts", "app/components/mail/overview/Headline.tsx", "app/components/mail/overview/WhatsWorking.tsx", "app/components/mail/overview/Folds.tsx"];
    for (const file of files) assert.doesNotMatch(read(file), /"Upgrades( from mail)?"|"upgrade", "upgrades"|By upgrades/, file);
    assert.match(read("app/components/mail/overview/metrics.ts"), /label: "Goals reached from mail"/);
    // The offers fold measures real paid checkouts, so it keeps "Upgrade rate".
    assert.match(read("app/components/mail/overview/Folds.tsx"), /Upgrade rate, mailed against the holdout/);
  });
});
