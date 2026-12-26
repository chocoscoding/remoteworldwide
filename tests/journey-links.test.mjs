import test from "node:test";
import assert from "node:assert/strict";
import { loginWithNext, signupWithNext } from "../app/lib/next-url.ts";

// Sign-in links name the prompt they sit in (`via`), so /login and /signup can count it as opened
// (app/lib/tracking/journey.ts). A missing or odd value adds nothing.
test("login and signup links carry the prompt that sent them", () => {
  assert.equal(loginWithNext("/"), "/login");
  assert.equal(loginWithNext("/", "navbar"), "/login?via=navbar");
  assert.equal(loginWithNext("/jobs/a-1a2b3c4d", "job-apply"), "/login?next=%2Fjobs%2Fa-1a2b3c4d&via=job-apply");
  assert.equal(signupWithNext("/sprint", "sprint"), "/signup?next=%2Fsprint&via=sprint");
  assert.equal(loginWithNext("/x", "bad value!"), "/login?next=%2Fx");
  assert.equal(loginWithNext("/x"), "/login?next=%2Fx");
});
