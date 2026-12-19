// Run with the local application and backend. Never submits applications or sends messages.
const { chromium } = require(
  require.resolve("playwright-core", { paths: [process.cwd(), require("node:path").resolve("../remoteworldwidebackend")] }),
);
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROME_BIN ||
      (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : undefined),
    headless: true,
  });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: "reduce" });
    p.setDefaultTimeout(14000);
    const paths = [
      "job-referral-finder",
      "ai-job-application",
      "ai-job-search-agent",
      "job-application-autopilot",
      "ai-job-research",
      "resume-job-comparison",
      "github-to-resume",
      "company-hiring-score",
      "ghost-job-detector",
      "hiring-momentum",
      "hiring-proof",
      "geographic-hiring-history",
      "job-listing-integrity",
      "company-hiring-watchlist",
    ];
    const base = process.env.RWW_TEST_ORIGIN || "http://localhost:3000";
    const results = [];
    const open = async (path) => {
      const res = await p.goto(base + path, { waitUntil: "load", timeout: 60000 });
      assert.equal(res.status(), 200);
      await p.locator("h1").first().waitFor();
      await p.waitForLoadState("networkidle", {timeout:4500}).catch(()=>{});
    };
    const width = async (n) => {
      await p.setViewportSize({ width: n, height: 960 });
      await p.waitForTimeout(120);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), n, "width " + n + " at " + p.url());
    };
    await open("/tools");
    await width(375);
    await width(1440);
    assert.equal(await p.locator(".rw-toolgrid a").count(), 22);
    for (const [index, slug] of paths.entries()) {
      try {
        await open("/tools/" + slug);
        await p.locator("#try-tool").waitFor();
        const q = p.locator('[aria-labelledby="faq-heading"] button').first();
        // A cold dev render can stream markup before its client handlers attach.
        await q.click();
        const answer = p.locator('[aria-labelledby="faq-heading"] button[aria-expanded=true]');
        if (!(await answer.isVisible())) {
          await answer.waitFor({timeout:1500}).catch(async () => {
            if (await q.getAttribute("aria-expanded")==="false") await q.click();
          });
        }
        await answer.waitFor();
        await q.click();
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(280);
        const entry = p.locator('#join a[href^="/signup"],#join a[href="#try-tool"]').first();
        const href = await entry.getAttribute("href");
        assert.ok(href.startsWith("/signup?next=") || href === "#try-tool", href);
        if (href === "#try-tool") {
          await entry.click();
          await p.waitForFunction(() => location.hash === "#try-tool");
        }
        await width(360);
        await width(1440);
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(300);
        if (index >= 7 || index === 4) {
          const box = p.locator("#try-tool");
          await box.locator("[name=company]").fill("Circle");
          await box.getByRole("button", { name: "Search companies" }).click();
          if (index === 7) {
            assert.equal(
              await box.getByRole("link", { name: "Circle", exact: true }).first().getAttribute("href"),
              "/companies/circle",
            );
          } else {
            await box.getByRole("button", { name: "Circle", exact: true }).first().click();
            await box.getByText("View company profile").waitFor();
            await box.getByText("Back to results").click();
          }
        }
        if (index === 1 || index === 3) {
          const area = p.locator("#try-tool");
          await area.getByLabel("Job title").fill("Product designer");
          if (index === 3) await area.getByLabel("Country code").fill("PT");
          await area.locator("button").first().click();
          const target = new URL(await area.locator("a").first().getAttribute("href"), base).searchParams.get("next");
          assert.ok(target.includes(index === 1 ? "board=Product+designer" : "country=PT"), target);
        }
        if (index === 0) {
          for (const [n, v] of Object.entries({
            employer: "Example",
            role: "Product designer",
            work: "I built a reusable button system.",
          }))
            await p.locator("[name=" + n + "]").fill(v);
          await p.getByText("Draft my request").click();
          assert.ok((await p.locator("#try-tool textarea").inputValue()).includes("Product designer"));
        }
        if (index === 5) {
          await p.getByText("Find jobs to compare").click();
          const scope = p.locator("#try-tool");
          await scope.getByText("Paste text", { exact: true }).click();
          await scope
            .locator("textarea")
            .first()
            .fill("My experience includes operations, software development and commercial design for multiple companies.");
          for (let i = 0; i < 2; i++) await scope.getByText("Continue", { exact: true }).click();
          await scope.getByLabel("Add a job to compare").click();
          await p.getByRole("option").first().click();
          await scope.getByText("Sign in to compare").waitFor();
        }
        if (index === 6) {
          if (!process.env.RWW_LIVE_GITHUB)
            await p.route("https://api.github.com/repos/octocat/Hello-World/commits*", (r) =>
              r.fulfill({ json: [{ sha: "test", commit: { message: "fix: improve keyboard navigation" } }] }),
            );
          const box = p.locator("#try-tool");
          await box.locator("[name=repository]").fill("octocat/Hello-World");
          await box.locator("[name=user]").fill("octocat");
          await box.getByText("Find commits").click();
          await box.locator('a[aria-label^="View commit"]').first().waitFor();
          const count = await box.locator('a[aria-label^="View commit"]').count();
          assert.ok(count);
          if (count) {
            await box.locator("div:has(>a[aria-label^='View commit']) button").first().click();
            assert.ok(await box.locator("textarea").first().inputValue());
          }
          console.log("public GitHub results", count);
          await box.locator("textarea").first().fill("Built a feature");
          await box.getByText("Build resume bullet").click();
          assert.match(await box.locator("textarea").last().inputValue(), /Built a feature/);
        }
        results.push([index, href]);
      } catch (e) {
        console.log("ERROR", index, e.message.slice(0, 160));
      }
    }
    await open("/pricing");
    await width(390);
    await width(1440);
    assert.equal(await p.getByRole("heading", { name: "What can I use for free?" }).count(), 0);
    await p.getByText("Compare all plan features", {exact:true}).click();
    await p.locator('table a[href="/tools/job-referral-finder"]').first().waitFor();
    console.log(results.length + " tools passed");
    assert.equal(results.length, 14);
    await open("/mcp");
    assert.equal(await p.locator(".rw-assistants img").count(), 8);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.getByLabel("Replay demo").click();
    await p.getByLabel("Pause demo").click();
    await p.getByLabel("Resume demo").click();
    await width(360);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
