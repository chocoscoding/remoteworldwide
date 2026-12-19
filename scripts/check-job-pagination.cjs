// Requires the local job board and at least three pages of jobs.
const assert = require("node:assert/strict");
const { chromium } = require(
  require.resolve("playwright-core", { paths: [process.cwd(), require("node:path").resolve("../remoteworldwidebackend")] }),
);

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : undefined),
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const origin = process.env.RWW_TEST_ORIGIN || "http://localhost:3000";
    const nav = page.getByRole("navigation", { name: "pagination" });
    const loading = page.getByRole("status", { name: "Loading jobs" });
    const jobs = page.locator(".rw-job a[href^='/jobs/']");
    let listRequests = 0;
    page.on("request", request => {
      if (new URL(request.url()).pathname === "/api/jobs") listRequests++;
    });
    await page.goto(origin + "/jobs?minHiringScore=1", { waitUntil: "load", timeout: 60000 });
    await nav.waitFor();
    await page.waitForLoadState("networkidle", {timeout:5000}).catch(() => {});
    const first = await jobs.first().getAttribute("href");
    async function move(label, target, hold) {
      const link = nav.getByRole("link", { name: label, exact: true });
      const href = await link.getAttribute("href");
      const expected = "/jobs?minHiringScore=1" + (target > 1 ? "&page=" + target : "");
      assert.equal(href, expected);
      // Hold the server response until the loading state has been observed.
      let resume;
      const gate = new Promise(resolve => { resume = resolve; });
      const route = async request => {
        if (request.request().headers().rsc === "1") await gate;
        await request.continue().catch(error => { if (!page.isClosed()) throw error; });
      };
      const match = url => url.pathname === "/jobs" && url.searchParams.get("page") === String(target);
      if (hold) await page.route(match, route);
      try {
        await link.click({ noWaitAfter: true });
        if (hold) {
          await loading.waitFor({ timeout: 5000 });
          const box = await loading.locator(".animate-pulse").first().boundingBox();
          assert(box && box.y >= 0 && box.y < 300);
          assert.equal(await jobs.count(), 0);
        }
      } finally {
        resume();
      }
      await page.waitForURL(origin + expected, {timeout: 45000});
      if (hold) await page.unroute(match, route);
      await loading.waitFor({ state: "hidden" });
      await jobs.first().waitFor();
      assert.equal(await nav.locator('[aria-current="page"]').innerText(), String(target));
      assert((await jobs.first().boundingBox()).y < page.viewportSize().height);
    }
    await move("Go to next page", 2, true);
    assert.notEqual(await jobs.first().getAttribute("href"), first);
    await page.setViewportSize({ width: 390, height: 844 });
    await move("3", 3, true);
    await move("Go to previous page", 2, false);
    await move("1", 1, false);
    assert.equal(await jobs.first().getAttribute("href"), first);
    assert.equal(listRequests, 0, "Server-rendered pages should not be fetched twice");

    // FilterProvider uses the History API for changes on the first page.
    await page.route("**/api/jobs?search=test-empty", route => route.fulfill({ json: { data: [], count: 0 } }));
    await page.evaluate(() => window.history.pushState(null, "", "/jobs?search=test-empty"));
    await page.getByText("No matching listings right now", { exact: true }).waitFor();
    await page.goBack();
    await jobs.first().waitFor();
    assert.equal(await jobs.first().getAttribute("href"), first);
    console.log("Desktop and mobile pagination, skeletons, filters and back navigation passed.");
  } finally {
    await browser.close();
  }
}
run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
