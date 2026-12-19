// Use synthetic documents only. Run with --live for the five real preview requests
// (the entire 15-minute visitor allowance). No account writes or email opt-in.
const { chromium } = require(
  require.resolve("playwright-core", { paths: [process.cwd(), require("node:path").resolve("../remoteworldwidebackend")] }),
);
const assert = require("node:assert/strict");
const resume =
  "Test Candidate\nProduct Designer\nSummary\nProduct designer improving onboarding, design systems and customer research.\n\nExperience\nProduct Designer, Example Studio, 2021 - Present\n- Responsible for designing onboarding flows in Figma that lifted activation by 12%.\n- Ran weekly user interviews and usability tests with customers in order to improve support.\n- Built a design system in collaboration with engineering.\n\nSkills\nFigma, user research, prototyping, design systems\n\nEducation\nBA Interaction Design, Example University";
const posting =
  "Senior Product Designer\nResponsibilities\n- Design onboarding flows and build a shared design system.\nRequirements:\n- Experience with Figma and prototyping\n- Strong portfolio of UX research and user interviews\n- Experience building React applications in production\n- Experience designing motion graphics in After Effects";
const root = "http://localhost:3000";
const live = process.argv.includes("--live");
const content = {
  name: "Test Candidate",
  title: "Product Designer",
  summary: resume,
  experience: [],
  links: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
};
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  try {
    const p = await b.newPage({ viewport: { width: live ? 1280 : 390, height: 900 } });
    p.setDefaultTimeout(18000);
    const errors = [];
    const requests = [];
    let refuse = false;
    const answer = (r, data) => r.fulfill({ json: { data } });
    p.on("pageerror", (err) => errors.push(err.message));
    await p.route("**/*", async (r) => {
      const req = r.request(),
        url = new URL(req.url()),
        key = url.pathname;
      if (url.origin !== root) return r.abort();
      if (key === "/api/public/score") {
        const input = req.postDataJSON();
        assert(!input.mailOptIn);
        requests.push(input);
        if (live) return r.continue();
        if (refuse) return r.fulfill({ status: 429, headers: { "Retry-After": "120" }, body: "Limit reached" });
        const score = requests.length % 2 ? 67 : 81;
        return answer(r, {
          score,
          gaps: ["React"],
          title: input.job || "Test role",
          details: {
            general: !!input.general,
            draft: input.resumeFile ? resume : undefined,
            requirements: input.general
              ? []
              : [
                  { text: "Use Figma", required: true, state: "satisfied", evidence: ["I designed flows"] },
                  { text: "React", required: true, state: "missing", evidence: [] },
                ],
            notes: [],
            advice: [],
            metrics: [{ label: "Readability", value: 70 }],
          },
        });
      }
      if (!live) {
        if (key === "/api/auth/session")
          return r.fulfill({
            json: {
              user: { id: "fixture", name: "Test Candidate", email: "user@example.test", verified: true },
              expires: new Date(Date.now() + 86400000).toISOString(),
            },
          });
        if (key === "/api/ai/resume/documents")
          return answer(r, [{ id: "editor-one", label: "My design resume", updatedAt: "2026-12-01", content }]);
        if (key === "/api/documents")
          return answer(r, [
            { id: "upload", kind: "resume", name: "My upload", addedAt: 100 },
            { id: "archived", kind: "resume", name: "Archived", archived: true },
            { id: "private", kind: "id", name: "Personal ID" },
          ]);
        if (key === "/api/ats/resume-for-doc") return answer(r, { resumeId: "preview" });
        if (key === "/api/ai/resume/preview") return answer(r, { content: { ...content, title: "Imported engineer" } });
        if (key.startsWith("/api/") && !key.startsWith("/api/jobs") && !key.startsWith("/api/auth/")) return r.abort();
      }
      return req.method() === "GET" ? r.continue() : r.abort();
    });
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    const field = (name) => p.getByLabel(name, { exact: true });
    await p.goto(root + "/tools/ats-resume-checker", { timeout: 85000, waitUntil: "domcontentloaded" });
    await p.waitForTimeout(2000);
    if (!live) {
      await btn("Choose a saved resume").click();
      await field("Saved resumes").waitFor();
      assert.equal(await field("Saved resumes").locator("option").count(), 3);
      await field("Saved resumes").selectOption("file-upload");
      await p.waitForFunction(() =>
        document.querySelector('textarea[aria-label="Resume text"]')?.value.includes("Imported engineer"),
      );
      await field("Saved resumes").selectOption("built-editor-one");
      await p.waitForFunction(
        () =>
          document.querySelector('textarea[aria-label="Resume text"]')?.value.includes("Product Designer") &&
          !document.querySelector('textarea[aria-label="Resume text"]').value.includes("Imported engineer"),
      );
      await field("Job posting").fill("https://jobs.example.org/posting");
      await btn("Check my resume").click();
      await btn("Change resume or job").click();
      assert.equal(requests.at(-1).job, "https://jobs.example.org/posting");
      await btn("Paste text").click();
      assert.equal(await field("Job posting").inputValue(), "");
      await field("Job posting").fill(posting);
      refuse = true;
      await btn("Check my resume").click();
      await p.locator(".rw-fit [role=alert]").waitFor();
      assert.equal(requests.at(-1).postingText, posting);
      refuse = false;
      await btn("Check my resume").click();
      await btn("Change resume or job").click();
      await btn("Upload a file").click();
      console.log("Saved library, pasted posting, external input, rate-limit recovery passed (fixtures)");
    }
    await btn("General check").click();
    await p
      .locator(".rw-drop input")
      .setInputFiles({ name: "example.txt", mimeType: "text/plain", buffer: Buffer.from(resume) });
    const score = async (name) => {
      const res = p.waitForResponse((r) => r.url().endsWith("/api/public/score"), { timeout: 65000 });
      await btn(name).click();
      const reply = await res;
      assert.equal(reply.status(), 200, "Scorer HTTP " + reply.status() + ", retry in " + reply.headers()["retry-after"] + "s");
      const body = await reply.json();
      assert(body.data.details);
      return body.data;
    };
    const first = await score("Check my resume");
    assert(first.details.general);
    assert(first.details.metrics.length > 0);
    await btn("Improve my resume").click();
    await btn("Accept rewrite").click();
    assert((await field("Resume draft").inputValue()).includes("Designed onboarding"));
    await btn("Restore original").click();
    assert((await field("Resume draft").inputValue()).includes("Responsible for designing"));
    await btn("Accept rewrite").click();
    const [download] = await Promise.all([p.waitForEvent("download"), btn("Download text copy").click()]);
    assert.equal(download.suggestedFilename(), "resume-review.txt");
    const revised = await score("Score again");
    assert(requests.at(-1).resumeText.includes("Designed onboarding"));
    assert(revised.details.general);
    console.log("General check, rewrite, restore, export, rescore passed", first.score, revised.score);
    await btn("Change resume or job").click();
    await btn("Pick from board").click();
    await field("Select a job").waitFor({ timeout: 30000 });
    await field("Find a job").fill("engineer");
    await btn("Find jobs").click();
    await p.locator(".rw-fit details summary").click({ timeout: 30000 });
    const boxes = p.locator(".rw-fit details input[type=checkbox]");
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    assert(await boxes.nth(2).isDisabled());
    const start = requests.length;
    await btn("Compare matches").click();
    const rows = p.locator('[aria-label="Resume results"] button[aria-pressed]');
    await rows.nth(2).waitFor({ timeout: 120000 });
    const scores = (await rows.locator("b").allTextContents()).map(Number);
    assert(scores[0] >= scores[1] && scores[1] >= scores[2]);
    assert.equal(new Set(requests.slice(start).map((x) => x.job)).size, 3);
    for (let i = 0; i < 3; i++) {
      await rows.nth(i).click();
      assert.equal(await rows.nth(i).getAttribute("aria-pressed"), "true");
      await p.getByText(/^Requirements \(/).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log("Three jobs, ranking, requirement views passed", scores);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 480));
  process.exitCode = 1;
});
