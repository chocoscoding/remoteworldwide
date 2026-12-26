import assert from "node:assert/strict";
import test from "node:test";
import { chatReply } from "../app/(pages)/(dashboard)/dashboard/agent/chatReply.ts";

test("read notifications stay collapsed and an empty feed has no extra controls", () => {
  const read = chatReply("notifications", { unreadCount: 0, items: [{ read: true, title: "Pod update" }] });
  assert.match(read.text, /No unread/);
  assert.equal(read.preview, 0);
  assert.equal(read.lines.length, 1);
  assert.equal(chatReply("notifications", { items: [] }).lines.length, 0);
});

test("uses the server unread total, shows at most three and keeps only dashboard links", () => {
  const items = [
    { title: "Past", read: true, href: "//example.org" },
    { title: "New", read: false, href: "/dashboard/pod" },
  ];
  const reply = chatReply("notifications", { unreadCount: 12, items });
  assert.match(reply.text, /12 unread notifications/);
  assert.equal(reply.preview, 3);
  assert.equal(reply.lines[0].href, "/dashboard/pod");
  assert.equal(reply.lines[1].href, undefined);
  assert.equal(items[0].title, "Past");
});

test("renders short results conversationally and leaves interactive tools available", () => {
  assert.match(chatReply("estimate_experience", { years: 1 }).text, /1 year of/);
  assert.equal(chatReply("assistant_activity", { activity: [{ tool: "search_jobs" }] }).lines[0].title, "Search jobs");
  assert.match(chatReply("career_memory", { evidence: [] }).text, /haven’t saved/);
  assert.equal(chatReply("search_jobs", {}), null);
  assert.equal(chatReply("resume_library", {}), null);
});
