const fs = require("fs");
const base = new URL(process.argv[2] || "https://www.remoteworldwide.net").origin;
const canonicalHost = "https://www.remoteworldwide.net";
const routes = [
  "/",
  "/jobs",
  "/companies",
  "/tools",
  "/tools/ai-resume-builder",
  "/tools/ats-resume-checker",
  "/tools/ai-cover-letter-generator",
  "/tools/job-application-autofill",
  "/tools/chrome-extension",
  "/tools/ai-mock-interview",
  "/tools/job-application-tracker",
  "/tools/job-referral-finder",
  "/tools/ai-job-application",
  "/tools/ai-job-search-agent",
  "/tools/job-application-autopilot",
  "/tools/ai-job-research",
  "/tools/resume-job-comparison",
  "/tools/github-to-resume",
  "/tools/company-hiring-score",
  "/tools/ghost-job-detector",
  "/tools/hiring-momentum",
  "/tools/hiring-proof",
  "/tools/geographic-hiring-history",
  "/tools/job-listing-integrity",
  "/tools/company-hiring-watchlist",
  "/mcp",
  "/pricing",
  "/compare",
  "/compare/jobscan",
  "/compare/teal",
  "/compare/huntr",
  "/compare/rezi",
  "/privacy-policy",
  "/terms",
  "/how-we-list-jobs",
  "/sprint",
  "/land-this-role",
];
async function read(path) {
  try {
    const res = await fetch(base + path, { signal: AbortSignal.timeout(50000) });
    const html = await res.text();
    const meta = [...html.matchAll(/<(?:meta|link)\s[^>]+>/gi)].map((m) => m[0]);
    const attr = (s, n) => s?.match(new RegExp(n + '="([^"]+)"', "i"))?.[1] || "";
    const canonical = attr(
      meta.find((m) => /rel="canonical"/i.test(m)),
      "href",
    );
    const rules =
      meta
        .filter((x) => /name="(robots|googlebot)"/i.test(x))
        .map((x) => attr(x, "content"))
        .join(" ") + (res.headers.get("x-robots-tag") || "");
    const content = html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
    const main = content.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || content;
    const words = (main.includes("<!--$?-->") ? content : main)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const schema = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => {
      try {
        return JSON.parse(m[1])["@type"] || "graph";
      } catch {
        return "invalid";
      }
    });
    const data = {
      schema,
      path,
      status: res.status,
      final: new URL(res.url).pathname,
      canonical,
      robots: rules,
      title: html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "",
      h1: /<h1[\s>]/i.test(content),
      textLength: words.length,
      freeMention: /\bfree\b/i.test(words),
      links: [...new Set([...content.matchAll(/<a\b[^>]*?\shref="(\/[^"?#]*)"/gi)].map((m) => m[1]))],
      description: meta.some((t) => /name="description"/i.test(t)),
      jsonLd: meta.length ? (html.match(/type="application\/ld\+json"/g) || []).length : 0,
    };
    return { data, html };
  } catch (e) {
    return { data: { path, error: e.message }, html: "" };
  }
}
(async () => {
  const [robots, index, sitemap] = await Promise.all(["/robots.txt", "/sitemap.xml", "/sitemaps/pages-0.xml"].map(read));
  const paths = [...sitemap.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  console.log(
    "Robots",
    robots.data.status,
    robots.html.slice(0, 440),
    "Index",
    index.data.status,
    "Pages sitemap",
    sitemap.data.status,
    paths.length,
  );
  const sections = {};
  for (const [, loc] of index.html.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(loc).pathname;
    if (!/^\/sitemaps\/[\w-]+\.xml$/.test(path)) continue;
    const response = path === "/sitemaps/pages-0.xml" ? sitemap : await read(path);
    const entries = [...response.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    sections[path] = { status: response.data.status, count: entries.length, sample: entries[0] };
    if (path !== "/sitemaps/pages-0.xml") {
      for (const entry of [
        entries[0],
        ...entries.filter((v) => /^\/companies\/(top|h1b-visa-sponsors|skilled-worker-visa-sponsors)$/.test(v)),
      ])
        if (entry && !paths.includes(entry)) paths.push(entry);
    }
  }
  const results = [];
  const queue = [...new Set([...routes, ...paths])];
  await Promise.all(
    Array.from({ length: base === canonicalHost ? 3 : 1 }, async () => {
      while (queue.length) {
        const path = queue.shift();
        const { data } = await read(path);
        data.listed = paths.includes(path);
        data.canonicalMatches = [path === "/" ? canonicalHost : canonicalHost + path, new URL(path, canonicalHost).href].includes(
          data.canonical,
        );
        results.push(data);
        console.log(
          path,
          data.status || data.error,
          data.listed ? "listed" : "absent",
          data.canonicalMatches ? "canonical" : data.canonical || "no canonical",
          /noindex/i.test(data.robots) ? "noindex" : "",
          data.h1 ? "h1" : "no h1",
          data.jsonLd,
        );
      }
    }),
  );
  for (const item of results) {
    item.incoming = results.filter((other) => other.path !== item.path && other.links?.includes(item.path)).length;
    item.section = routes.includes(item.path) ? "feature" : "sample";
  }
  const hub = results.find((item) => item.path === "/tools");
  const failures = results.filter((item) => {
    const tool = item.path.startsWith("/tools/");
    const missing =
      tool &&
      (!hub?.links?.includes(item.path) ||
        !["WebApplication", "FAQPage", "BreadcrumbList"].every((t) => item.schema?.includes(t)));
    return (
      item.status !== 200 ||
      item.final !== item.path ||
      !item.canonicalMatches ||
      !item.listed ||
      !item.title ||
      !item.h1 ||
      !item.description ||
      /noindex|\bnone\b/i.test(item.robots) ||
      missing ||
      item.schema?.includes("invalid")
    );
  });
  if (
    failures.length ||
    robots.data.status !== 200 ||
    !sections["/sitemaps/pages-0.xml"] ||
    Object.values(sections).some((entry) => entry.status !== 200)
  ) {
    console.error(
      "Crawl checks failed",
      failures.map((item) => item.path),
    );
    process.exitCode = 1;
  }
  for (const item of results) delete item.links;
  results.sort((a, b) => a.path.localeCompare(b.path));
  if (process.argv[3])
    fs.writeFileSync(
      process.argv[3],
      JSON.stringify(
        {
          base,
          sections,
          robotsStatus: robots.data.status,
          robots: robots.html.slice(0, 2500),
          index: index.data.status,
          sitemap: sitemap.data.status,
          checkedEntries: paths,
          results,
        },
        null,
        2,
      ),
    );
})();
