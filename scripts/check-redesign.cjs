// Run against the local dev frontend and its backend. Never issue third-party writes.
const { chromium } = require(
  require.resolve("playwright-core", { paths: [process.cwd(), require("node:path").resolve("../remoteworldwidebackend")] }),
);
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = "http://localhost:3000";
const file = process.env.RWW_AUDIT_FILE || path.join(require("node:os").tmpdir(), "rww-boards.json");
const feedback = "/mail/feedback?s=" + "a".repeat(24) + "&t=" + "b".repeat(24) + "&a=";
const pair = (path) => [path, path];
const routes = [
  ...pair("/forgot-password"),
  ...pair("/companies"),
  "profile",
  "/companies/top",
  "/companies/hiring-in-usa",
  "profile",
  "/compare",
  ...pair("/compare/jobscan"),
  "/compare",
  ...pair("/missing-redesign-page"),
  ...pair("/tools"),
  "/",
  "/",
  "/",
  "/",
  ...pair("/how-we-list-jobs"),
  "listing",
  ...pair("/land-this-role"),
  feedback + "great",
  feedback + "no",
  null,
  ...pair("/mcp"),
  ...pair("/pod/" + "A".repeat(30)),
  ...pair("/pricing"),
  ...pair("/privacy-policy"),
  ...pair("/login"),
  ...pair("/signup"),
  ...pair("/sprint"),
  ...pair("/terms"),
  ...pair("/tools/ats-resume-checker"),
  "/companies/h1b-visa-sponsors",
  "/companies/skilled-worker-visa-sponsors",
];
assert.equal(routes.length, 48);
const mobile = new Set([1, 3, 6, 7, 10, 11, 13, 15, 18, 21, 24, 26, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47]);
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  const results = [];
  const selection = process.argv.slice(2).map(Number);
  const queue = routes.map((route, id) => ({ route, id })).filter((x) => !selection.length || selection.includes(x.id));
  const ctx = await b.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const response = await ctx.request.get(root + "/api/jobs");
  const { data } = await response.json();
  const listing = data.find((j) => j.slug && j.company?.slug);
  assert(listing);
  async function worker() {
    while (queue.length) {
      const { route, id } = queue.shift();
      if (!route) {
        results.push({ id, status: "design review only" });
        continue;
      }
      const width = mobile.has(id) ? 390 : id === 19 ? 768 : 1440;
      const uri =
        route === "listing" ? "/jobs/" + listing.slug : route === "profile" ? "/companies/" + listing.company.slug : route;
      const p = await b.newPage({ permissions: ["clipboard-read", "clipboard-write"] });
      p.setDefaultTimeout(15000);
      await p.setViewportSize({ width, height: 950 });
      const errors = [];
      const checks = [];
      const record = { id, width, path: uri.split("?")[0], checks, errors };
      let fault = false;
      p.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
      await p.route("**/*", (r) => {
        const req = r.request(),
          u = new URL(req.url());
        if (u.origin !== root) return r.abort();
        if (fault && u.pathname === "/api/public/score")
          return r.fulfill({ json: { data: { score: 68, gaps: [], details: { general: true, metrics: [null] } } } });
        if (u.pathname === "/api/mail/feedback/comment" && req.method() === "POST")
          return r.fulfill({ json: { success: true } });
        if (u.pathname.startsWith("/api/mail/feedback")) return r.abort();
        return ["HEAD", "GET"].includes(req.method()) ? r.continue() : r.abort();
      });
      try {
        const res = await p.goto(root + uri, { waitUntil: "domcontentloaded", timeout: 85000 });
        assert(res.ok() || ([12, 13].includes(id) && res.status() === 404), "HTTP " + res.status());
        await p.evaluate(() => document.fonts.ready);
        // A server-rendered control can be visible before React has attached its listeners.
        if (![12,13].includes(id)) await p.locator("nav[aria-label='Main']").getByText("Sign in",{exact:true}).first().waitFor({timeout:30000});
        const meta = await p.evaluate(() => ({
          title: document.querySelector("h1")?.innerText?.slice(0, 80),
          width: document.documentElement.scrollWidth,
          links: [
            ...new Set(
              [...document.links]
                .map((a) => a.getAttribute("href"))
                .filter((v) => v && !v.includes("?") && v.startsWith("/") && !v.startsWith("/api/")),
            ),
          ].length,
          buttons: document.querySelectorAll("button").length,
        }));
        record.rendered = meta;
        assert(meta.width <= width + 1, "overflow " + meta.width);
        assert(!/Application error|Something went wrong|Internal Server Error/.test(meta.title || ""), "unexpected error view");
        checks.push("render and width");
        const click = async (locator) => locator.first().click();
        const button = (name) => p.getByRole("button", { name, exact: true });
        const link = async (sel) => {
          const href = await p.locator(sel).first().getAttribute("href");
          assert(href && href !== "#", "empty link");
          checks.push("link " + href.split("?")[0]);
        };
        const toggle = async (selector) => {
          const summary = p.locator(selector).first();
          await summary.click();
          assert(await summary.evaluate((el) => el.parentElement.open));
          checks.push("disclosure");
        };
        if (id === 18 || id === 19) {
          await click(button("Open menu"));
          await button("Close menu").waitFor();
          await p.keyboard.press("Escape");
          await button("Open menu").waitFor();
          checks.push("mobile menu");
        }
        switch (id) {
          case 0:
          case 1:
          case 36:
          case 37:
          case 38:
          case 39: {
            const email = p.locator("input[type=email],input[name=email]").first();
            await email.fill("synthetic@example.test");
            assert.equal(await email.inputValue(), "synthetic@example.test");
            if (id >= 36) {
              const pass = p.locator("input[type=password]").first();
              await pass.fill("test-only");
              assert.equal(await pass.inputValue(), "test-only");
            }
            checks.push("form input");
            break;
          }
          case 2:
          case 3: {
            await p.locator(".rw-directory select").selectOption("80");
            await p.locator(".rw-directory input[type=checkbox]").check();
            const resp = p.waitForResponse((r) => r.url().includes("letter=A&open=1"), { timeout: 25000 });
            await p.locator(".rw-alpha").getByText("A", { exact: true }).click();
            const rows = (await (await resp).json()).data;
            assert(rows.length && rows.every((x) => /^a/i.test(x.name) && (x.hiringScore ?? 100) >= 80 && x._count.jobs > 0));
            await p.locator(".rw-company").first().waitFor();
            checks.push("letter, live jobs, score");
            break;
          }
          case 4:
          case 7:
            await toggle("header details summary");
            await link("a[href^='/login']");
            await link(".rw-job a[href^='/jobs/']");
            break;
          case 5:
          case 6:
          case 46:
          case 47:
            await link(".rw-tabs a[href='/companies']");
            assert((await p.locator(".rw-company").count()) || (await p.getByText(/No matching companies/).count()));
            await p.getByLabel("More regions").selectOption("apac");
            await p.waitForURL("**/companies/hiring-in-apac", { timeout: 30000 });
            checks.push("regional list");
            break;
          case 8:
          case 11:
            await click(p.locator(".rw-compare a[href='/compare/jobscan']"));
            await p.waitForURL("**/compare/jobscan", { timeout: 25000 });
            checks.push("open comparison");
            break;
          case 9:
          case 10:
          case 23:
          case 24:
            await link(id < 23 ? ".rw-compare a[href]" : ".rw-split a[href]");
            if (await p.locator(".rw-compare button[aria-expanded]").count()) {
              const trigger = p.locator(".rw-compare button[aria-expanded=false]").first();
              await trigger.click();
              assert(await p.locator(".rw-compare button[aria-expanded=true]").count());
              checks.push("expand FAQ");
            }
            break;
          case 12:
          case 13:
            assert.equal(meta.title, "Page not found");
            await link("a[href='/']");
            checks.push("shared ErrorScreen, 404");
            // Deliberately return a malformed fixture to exercise the actual route error boundary and retry.
            fault = true;
            await p.goto(root + "/tools/ats-resume-checker", { waitUntil: "domcontentloaded", timeout: 45000 });
            await p.locator("nav[aria-label='Main']").getByText("Sign in",{exact:true}).first().waitFor({timeout:30000});
            await click(button("General check"));
            await click(button("Paste resume text"));
            await p
              .getByLabel("Resume text", { exact: true })
              .fill("A synthetic resume for local browser tests of the route error boundary only.");
            await click(button("Check my resume"));
            await p.getByRole("heading", { name: "Something went wrong" }).waitFor();
            fault = false;
            await button("Try again").evaluate((el) => el.click());
            await p.locator(".rw-fit").waitFor();
            checks.push("error boundary and retry");
            break;
          case 14:
          case 15:
            await click(p.locator("main a[href='/tools/ats-resume-checker']"));
            await p.waitForURL("**/tools/ats-resume-checker", { timeout: 30000 });
            checks.push("open checker");
            break;
          case 16:
          case 17:
          case 18:
          case 19: {
            const chooseCountry = async (query, label) => {
              await p.getByRole("button", { name: /^Country of residence/ }).click();
              await p.getByRole("combobox", { name: "Search countries" }).fill(query);
              await p.getByRole("option", { name: label, exact: true }).click();
            };
            if (id !== 17) await chooseCountry("PT", "Portugal");
            assert.equal(await p.locator(".rw-job-action").getByText(/Not listed for/).count(), 0);
            const panel = p.locator(".rw-fit-panel");
            const stepButton = (name) => panel.getByRole("button", { name, exact: true });
            const fits = () => panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1);
            await stepButton("Paste text").click();
            const sample = "Synthetic test resume for checking the three-step preview without sending any data.";
            await panel.getByRole("textbox").fill(sample);
            await stepButton("Continue").click();
            const jobPicker = panel.getByRole("combobox", { name: "Select a job" });
            await jobPicker.click();
            const choices = p.getByRole("option");
            await choices.first().waitFor();
            assert(await p.getByRole("listbox").evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
            await choices.nth((await choices.count()) > 1 ? 1 : 0).click();
            assert(await fits());
            await stepButton("Continue").click();
            await panel.getByText("Compare jobs", { exact: true }).waitFor();
            const add = panel.getByLabel("Add a job to compare");
            if (await add.count()) {
              await add.click();
              await p.getByRole("option").first().click();
            }
            assert(await fits());
            await stepButton("Back").click();
            await stepButton("Back").click();
            assert.equal(await panel.getByRole("textbox").inputValue(), sample);
            await panel.getByRole("combobox", { name: "Step 1 of 3" }).click();
            await p.getByRole("option", { name: "Compare jobs" }).click();
            await panel.getByText("Step 3 of 3").waitFor();
            const remove = panel.getByRole("button", { name: /^Remove / });
            if (await remove.count()) {
              await remove.first().click();
              assert.equal(await remove.count(), 0);
            }
            await panel.getByRole("combobox", { name: "Step 3 of 3" }).click();
            await p.getByRole("option", { name: "Your resume" }).click();
            assert.equal(await panel.getByRole("textbox").inputValue(), sample);
            await chooseCountry("anywhere", "Anywhere in the world");
            const action = p.locator(".rw-job-action button.rw-btn").first();
            await action.click({ timeout: 24000 });
            await click(p.locator("dialog[open]").getByText("Paste text"));
            await p.locator("dialog[open] textarea").fill("test");
            await p.keyboard.press("Escape");
            assert.equal(await p.locator("dialog[open]").count(), 0);
            checks.push("country, resume wizard, fit dialog");
            break;
          }
          case 20:
          case 21:
          case 34:
          case 35:
          case 42:
          case 43: {
            const fragments = await p.locator("a[href^='#']").evaluateAll((els) => els.map((a) => a.hash).filter(Boolean));
            assert(fragments.length);
            assert.deepEqual(
              await p.evaluate((ids) => ids.filter((id) => !document.getElementById(id.slice(1))), fragments),
              [],
            );
            checks.push("section destinations");
            break;
          }
          case 22: {
            for (const summary of await p.locator(".rw-jobfit details summary").all()) {
              await summary.click();
              if (!(await summary.evaluate((s) => s.parentElement.open))) await summary.click();
              assert(await summary.evaluate((s) => s.parentElement.open));
            }
            await link("article a[href^=http]");
            checks.push("all tool accordions");
            break;
          }
          case 25:
          case 26: {
            const comment = p.locator("#mail-feedback-comment");
            await comment.fill("Synthetic feedback");
            await click(p.locator("form[aria-label='Mail feedback comment'] button"));
            await p.getByText(/Got it. Thank you/).waitFor();
            checks.push("feedback form with simulated receipt");
            break;
          }
          case 28:
          case 29: {
            await link("a[href='/mcp/connect']");
            for (const copy of await p.locator(".rw-prompts button").all()) {
              await copy.click();
              await p.getByText("Copied", { exact: true }).first().waitFor();
            }
            assert(await p.locator(".rw-prompts button").count());
            checks.push("copy prompts");
            await click(p.locator("a[href='/mcp/connect']"));
            await p.waitForURL(/\/login\?next=/, { timeout: 30000 });
            assert.equal(new URL(p.url()).searchParams.get("next"), "/dashboard/mcp");
            checks.push("signed-out MCP setup");
            break;
          }
          case 30:
          case 31:
            await link("a[href*='signup?']");
            await link("a[href*='login?']");
            break;
          case 32:
          case 33: {
            const cards = await p.locator(".rw-pricing").innerText();
            await click(button("Yearly"));
            await p.locator('[aria-label="Billing"] button[aria-pressed="true"]').filter({hasText:"Yearly"}).first().waitFor();
            assert.notEqual(await p.locator(".rw-pricing").innerText(), cards);
            await click(button("Quarterly"));
            await click(button("Monthly"));
            await link("a[href='#guarantee']");
            checks.push("billing intervals");
            break;
          }
          case 40:
          case 41:
            await click(p.locator(".rw-sprint a[href*='login']"));
            await p.waitForURL(/\/login\?next=/, { timeout: 30000 });
            assert.equal(new URL(p.url()).searchParams.get("next"), "/sprint");
            checks.push("sprint sign-in return");
            break;
          case 44:
          case 45: {
            for (const mode of ["Paste text", "General check", "Paste a link", "Pick from board"]) {
              await click(button(mode));
              await p.locator(".rw-source button[aria-pressed=true]").filter({ hasText: mode }).waitFor({ timeout: 3000 });
            }
            await p.getByLabel("Select a job", { exact: true }).waitFor({ timeout: 20000 });
            await click(button("Paste resume text"));
            await p.getByLabel("Resume text", { exact: true }).fill("test");
            await click(button("Check my resume"));
            await p.locator(".rw-fit [role=alert]").waitFor();
            checks.push("source switch, live picker, validation");
            break;
          }
        }
        record.status = errors.length ? "error" : "pass";
      } catch (e) {
        record.status = "failed";
        errors.push(e.message.slice(0, 300));
      } finally {
        results.push(record);
        console.log(id, record.status, errors[0]?.slice(0, 80) || "");
        await p.close();
        fs.writeFileSync(
          file,
          JSON.stringify(
            results.sort((a, b) => a.id - b.id),
            null,
            2,
          ),
        );
      }
    }
  }
  try {
    await Promise.all([worker(), worker()]);
  } finally {
    await b.close();
  }
  if (results.some((r) => r.errors?.length)) process.exitCode = 1;
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
