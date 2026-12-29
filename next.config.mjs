// Everything the browser is allowed to load, kept next to the CSP that names it so the
// two cannot drift. The remote image hosts below are the same four `images.remotePatterns`
// configures; adding one there means adding it to `img-src` here.
//
// WHAT HAS TO BE TRUE BEFORE THE CSP IS SWITCHED FROM REPORT-ONLY TO ENFORCING:
//
//  1. `'unsafe-inline'` has to leave `script-src`, or the policy buys almost nothing —
//     and that is the whole difficulty. Google Analytics' config block and Hotjar's
//     bootstrap are both INLINE (app/layout.tsx), and Next.js emits its own inline
//     hydration bootstrap. All three need a per-request nonce, which `next.config.mjs`
//     cannot mint — a static header has no request. That means moving the CSP into
//     middleware, generating a nonce there, and passing it to every <Script> via
//     `next/script`'s `nonce` prop. Until that work is done, enforcing this policy would
//     either break analytics or allow any injected inline script anyway.
//  2. `'unsafe-eval'` has to be confirmed unnecessary in production. `next dev` needs it;
//     a production build should not. Verify against a real `next build && next start`,
//     not the dev server.
//  3. `connect-src` has to be checked against the two runtime-configured endpoints this
//     file cannot know: the voice gateway's WebSocket (its URL arrives in an API
//     response — app/lib/voice/gateway.ts) and the presigned S3 part URLs the recorder
//     PUTs to (app/lib/voice/capture/s3Upload.ts). Both are whatever the backend says
//     they are, so they must be read off a live deploy, not guessed here.
//  4. Report-only reports have to have been collected for long enough to cover the admin
//     screens — the Cloudinary upload widget only loads there, so ordinary browsing
//     never exercises `frame-src` or its script host.
//
// Note that `frame-ancestors` is IGNORED in a report-only policy, by spec. The real
// clickjacking defence here is `X-Frame-Options` below; the directive is kept so the
// policy is complete on the day it is enforced.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  // GA's loader, Hotjar's loader + the script its inline bootstrap appends, the
  // Cloudinary upload widget (admin screens only), and Vercel's analytics script, which
  // is same-origin in production but comes from va.vercel-scripts.com elsewhere.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://static.hotjar.com https://script.hotjar.com https://upload-widget.cloudinary.com https://va.vercel-scripts.com",
  // Tailwind is bundled, but React `style` props and Quill both write inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://lh3.googleusercontent.com https://*.b-cdn.net https://res.cloudinary.com https://www.googletagmanager.com https://*.google-analytics.com https://*.hotjar.com",
  // next/font self-hosts Manrope at build time, so only Hotjar's own faces are remote.
  "font-src 'self' data: https://static.hotjar.com",
  // blob: is the interview recorder's playback; b-cdn is the media CDN.
  "media-src 'self' blob: https://*.b-cdn.net",
  // 'self' covers the backend and the AI service: both are reached through the rewrites
  // above, on this origin. See point 3 for what is knowingly missing.
  "connect-src 'self' https://api.github.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.hotjar.com wss://*.hotjar.com https://api.elevenlabs.io wss://api.elevenlabs.io https://api.cloudinary.com https://res.cloudinary.com",
  "frame-src 'self' https://upload-widget.cloudinary.com https://vars.hotjar.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  // Add "upgrade-insecure-requests" back when this becomes the enforced Content-Security-Policy.
  // Browsers ignore it in a report-only policy and log a console error saying so.
].join("; ");

// A one-segment /jobs/<slug> that is not a listing (see the last rewrites): listing slugs carry a
// long number (title-<hex><13-digit time>) or, since 2026-11-05, "-<8 hex>" at the end.
const LANDING_SLUG = String.raw`(?![^/]*\d{10})(?![^/]*-[0-9a-f]{8}(?![^/]))[^/]+`;
// ?page=N on a landing page, captured so the rewrite can put it in the path (a cached page may not
// read the query string). Any non-empty value: the page itself 404s a bad one, as it always has.
const PAGE_QUERY = [{ type: "query", key: "page", value: "(?<page>[^/]+)" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dev only: lets phones and laptops on the same Wi-Fi open `next dev` at this machine's LAN
  // address (http://192.168.x.x:3000). Next 16 refuses its dev scripts and live reload to any
  // origin but localhost otherwise, so the page loads but never runs. Ignored by `next build`.
  allowedDevOrigins: ["192.168.*.*", "127.0.0.1"],
  // The job share card reads its Manrope cuts with readFile at runtime, which the tracer
  // can't follow, so name them or the deployed route has no fonts.
  outputFileTracingIncludes: {
    "/api/og/job": ["./assets/fonts/**/*"],
  },
  // A rewrite clones the request body and caps the clone at 10MB by default —
  // then TRUNCATES rather than erroring, so a 10MB upload arrives as a broken
  // multipart with no clue why. This ceiling is the document limit plus room
  // for the multipart envelope; multer enforces the real 10MB and returns 413.
  experimental: {
    proxyClientMaxBodySize: "12mb",
    // Rewrites give up after 30 s by default and answer with a bare 500. The
    // admin job parser is still one synchronous crawl-then-extract request (a
    // static read, maybe a browser render, then Groq), which can run past that.
    // Job imports poll instead, so nothing else should come near this ceiling.
    proxyTimeout: 120_000,
  },
  // `/privacy` is the address people type and forms ask for (the Chrome Web
  // Store listing, OAuth consent screens), but the policy lives at
  // /privacy-policy, which is also its canonical URL and what the sitemap lists.
  // A permanent redirect gives both addresses one document rather than a second
  // copy that could drift out of date.
  async redirects() {
    return [
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      ...["us", "united-states", "america"].map(slug => ({ source: `/jobs/${slug}`, destination: "/jobs/usa", permanent: true })),
      { source: "/jobs/united-kingdom", destination: "/jobs/uk", permanent: true },
      { source: "/jobs/latam", destination: "/jobs/latin-america", permanent: true },
      { source: "/jobs/frontend-developer", destination: "/jobs/frontend", permanent: true },
      { source: "/jobs/h1b-visa-sponsor", destination: "/jobs/h1b", permanent: true },
      { source: "/jobs/skilled-worker-visa-sponsor", destination: "/jobs/uk-visa-sponsorship", permanent: true },
      // The routes behind /jobs/<slug> and ?page=N (see the last rewrites) are never public addresses.
      // Redirects only see the address that was asked for, so the rewrites themselves still reach them.
      { source: "/jobs/landing/:slug", destination: "/jobs/:slug", permanent: false },
      { source: "/jobs/landing/:slug/:page", destination: "/jobs/:slug?page=:page", permanent: false },
      { source: "/jobs/:id/:segment/:page", destination: "/jobs/:id/:segment?page=:page", permanent: false },
      // The same for the cached company and blog lists (2026-12-24): ?page=N is rewritten into these
      // paths (see the rewrites), which are never public addresses themselves.
      { source: "/companies/:slug/:page", destination: "/companies/:slug?page=:page", permanent: false },
      { source: "/blogs/p/:page", destination: "/blogs?page=:page", permanent: false },
      { source: "/jobs/p/:page", destination: "/jobs?page=:page", permanent: false },
      { source: "/blogs/category/:slug/:page", destination: "/blogs/category/:slug?page=:page", permanent: false },
      // /blogs?category=x was answered by the page itself (a 308 to the category), which made /blogs read
      // the query string and run on every visit. A category the blog does not have is a 404 there.
      { source: "/blogs", has: [{ type: "query", key: "category", value: "(?<category>[^/]+)" }], destination: "/blogs/category/:category", permanent: true },
    ];
  },
  // Authentication is hosted by the Express backend (@auth/express).
  // Proxying /api/auth/* keeps the Auth.js cookies first-party and the
  // Google OAuth callback URL unchanged ({origin}/api/auth/callback/google).
  async rewrites() {
    const backend = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";
    const afterFiles = [
      {
        source: "/api/auth/:path*",
        destination: `${backend}/api/auth/:path*`,
      },
      // Same first-party-cookie reasoning as /api/auth: these backend routes
      // authenticate via the Auth.js session cookie, so the browser must
      // reach them on the frontend origin.
      {
        source: "/api/sessions/:path*",
        destination: `${backend}/api/sessions/:path*`,
      },
      {
        source: "/api/users/:path*",
        destination: `${backend}/api/users/:path*`,
      },
      // The blog, its conversions and settings live on the backend.
      {
        source: "/api/blog/:path*",
        destination: `${backend}/api/blog/:path*`,
      },
      // Dashboard settings and billing: same first-party-cookie reasoning.
      {
        source: "/api/settings/:path*",
        destination: `${backend}/api/settings/:path*`,
      },
      // The account itself: how it signs in, its data export and its deletion. Same
      // first-party-cookie reasoning as /api/settings — and the export is a download the
      // browser starts, so it has to come from this origin.
      {
        source: "/api/account/:path*",
        destination: `${backend}/api/account/:path*`,
      },
      {
        source: "/api/billing/:path*",
        destination: `${backend}/api/billing/:path*`,
      },
      {
        source: "/api/pod/:path*",
        destination: `${backend}/api/pod/:path*`,
      },
      // The invite counts: the sidebar meter and the win share read them from
      // every dashboard screen. The invites page itself still fetches its
      // overview server-side.
      {
        source: "/api/invites/:path*",
        destination: `${backend}/api/invites/:path*`,
      },
      // One entry covers /api/documents, /:id and /:id/link.
      {
        source: "/api/documents/:path*",
        destination: `${backend}/api/documents/:path*`,
      },
      // The user's job-board bookmarks (app/lib/bookmarks/api.ts). The job page's bookmark button
      // asks on every signed-in visit, so it must not be a server action (one function run each).
      {
        source: "/api/bookmarks/:path*",
        destination: `${backend}/api/bookmarks/:path*`,
      },
      // The bell polls this from every dashboard screen.
      {
        source: "/api/notifications",
        destination: `${backend}/api/notifications`,
      },
      {
        source: "/api/notifications/:path*",
        destination: `${backend}/api/notifications/:path*`,
      },
      // The job picker: imports, saved jobs and Remote Worldwide listings, all
      // behind the session cookie. A `:path*` rule also matches the bare prefix,
      // so `/api/saved-jobs` itself needs no second entry. Rewrites run after
      // static routes, so a static app/api/saved-jobs/route.ts would silently
      // shadow these — don't add one.
      {
        source: "/api/saved-jobs/:path*",
        destination: `${backend}/api/saved-jobs/:path*`,
      },
      {
        source: "/api/job-imports/:path*",
        destination: `${backend}/api/job-imports/:path*`,
      },
      {
        source: "/api/platform-jobs/:path*",
        destination: `${backend}/api/platform-jobs/:path*`,
      },
      // The plan, applications and goals: same session-cookie reasoning, and the
      // same one-rule-per-prefix note as above.
      {
        source: "/api/tasks/:path*",
        destination: `${backend}/api/tasks/:path*`,
      },
      {
        source: "/api/hiring/:path*",
        destination: `${backend}/api/hiring/:path*`,
      },
      {
        source: "/api/agent/:path*",
        destination: `${backend}/api/agent/:path*`,
      },
      {
        source: "/api/applications/:path*",
        destination: `${backend}/api/applications/:path*`,
      },
      // The apply wizard's saved progress, so a refresh or a later visit continues where it stopped.
      {
        source: "/api/apply-sessions/:path*",
        destination: `${backend}/api/apply-sessions/:path*`,
      },
      {
        source: "/api/goals/:path*",
        destination: `${backend}/api/goals/:path*`,
      },
      // The streak, freezes, gifts and repairs, derived server-side from the
      // activity log: same session-cookie reasoning.
      {
        source: "/api/streak/:path*",
        destination: `${backend}/api/streak/:path*`,
      },
      // Interview prep tracks: same session-cookie reasoning. Their likely
      // questions are the AI service's and go through /api/ai instead.
      {
        source: "/api/prep-tracks/:path*",
        destination: `${backend}/api/prep-tracks/:path*`,
      },
      // The user's own contacts (LinkedIn import, people kept from referral
      // search) and the referral asks they have sent: same session-cookie
      // reasoning and one-rule-per-prefix note. The import is a multipart upload
      // of up to 10MB, which proxyClientMaxBodySize above already allows for.
      {
        source: "/api/contacts/:path*",
        destination: `${backend}/api/contacts/:path*`,
      },
      {
        source: "/api/referral-requests/:path*",
        destination: `${backend}/api/referral-requests/:path*`,
      },
      // Recommendations: the candidate's list, one recommendation, and sending
      // answers — same session-cookie reasoning. /admin under it is reachable
      // too, but the backend requires an ADMIN session there; the admin screens
      // use server actions anyway (libs/recommendations-admin.ts).
      {
        source: "/api/recommendations/:path*",
        destination: `${backend}/api/recommendations/:path*`,
      },
      // The extension's "Request support": a page it could not read, sent for
      // review. Same session-cookie reasoning and one-rule-per-prefix note —
      // the bare POST /api/coverage-requests is matched by this `:path*` rule.
      // /admin under it is the review queue; like recommendations, the backend
      // requires an ADMIN session there and the admin screen uses server
      // actions (libs/coverage-admin.ts).
      {
        source: "/api/coverage-requests/:path*",
        destination: `${backend}/api/coverage-requests/:path*`,
      },
      // The public job board's reads: the /jobs search, a company page's listings and one listing
      // by slug. They were Prisma routes here until 2026-10-15 and moved so scrapers meet the
      // backend's per-visitor rate limit (proxy.ts tells it who each visitor is). No session.
      // `/api/jobs/:slug` also reaches the backend's /api/jobs/bot and /parse, which keep their own
      // guards (the bot's token, an admin session). The site has no database since 2026-10-20:
      // writing listings, companies and filters goes through libs/query.ts to the backend.
      // Don't add an app/api/jobs route: a static route runs before these and would shadow them.
      {
        source: "/api/jobs",
        destination: `${backend}/api/jobs`,
      },
      {
        source: "/api/jobs/company/:id",
        destination: `${backend}/api/jobs/company/:id`,
      },
      // An "Apply Now" press on a job page, counted for the admin's job page (JobDescription.tsx).
      {
        source: "/api/jobs/:id/apply-click",
        destination: `${backend}/api/jobs/:id/apply-click`,
      },
      // A view of a job page, counted the same way (the admin's job page shows it as impressions).
      {
        source: "/api/jobs/:id/impression",
        destination: `${backend}/api/jobs/:id/impression`,
      },
      {
        source: "/api/jobs/:slug",
        destination: `${backend}/api/jobs/:slug`,
      },
      // The /companies list's search and paging (companies/Client.tsx). Public reads; the
      // backend's writes under the same path need an admin session.
      {
        source: "/api/companies",
        destination: `${backend}/api/companies`,
      },
      {
        source: "/api/companies/:path*",
        destination: `${backend}/api/companies/:path*`,
      },
      // Same-origin door to the admin job parser, so the Auth.js cookie is sent
      // and the backend can require an admin session instead of a token that
      // used to ship to every browser.
      {
        source: "/api/admin/job-parse",
        destination: `${backend}/api/jobs/parse`,
      },
      {
        source: "/api/lead-magnets/claim",
        destination: `${backend}/api/blog/claims`,
      },
      // The /waitlist signup form. Public, no session; signups land in the
      // backend's Subscriber collection alongside lead-magnet emails.
      {
        source: "/api/waitlist",
        destination: `${backend}/api/waitlist`,
      },
      // The tracker's batches (app/lib/tracking): page views, presses and form sends, for the
      // admin's users and activity screens. Session cookie when signed in; signed out, only with
      // analytics consent. The admin screens read them back through server actions, not here.
      {
        source: "/api/track",
        destination: `${backend}/api/track`,
      },
      // Cookieless page counts (ActivityTracker, mode "none"): { path } only, no cookie or id.
      {
        source: "/api/track/count",
        destination: `${backend}/api/track/count`,
      },
      // Joining the Remote Job Sprint (/sprint) and a CV review or guarantee claim (billing and
      // resume screens). Session cookie; the backend's isAuthenticated is the boundary.
      {
        source: "/api/mail/sprint/:path*",
        destination: `${backend}/api/mail/sprint/:path*`,
      },
      {
        source: "/api/service-requests",
        destination: `${backend}/api/service-requests`,
      },
      // The free resume score for signed-out visitors on /tools/ats-resume-checker
      // (app/components/tools/PreviewScoreForm.tsx). The backend keeps its own visitor budgets.
      {
        source: "/api/public/score",
        destination: `${backend}/api/public/score`,
      },
      // An ad slot asking for its ad (the backend decides from the viewer's plan whether to send
      // one) and counting a view or a press (app/components/main/AdSlot.tsx). /api/ads/admin under
      // it needs an ADMIN session there; the admin screen uses server actions (libs/ads-admin.ts).
      {
        source: "/api/ads",
        destination: `${backend}/api/ads`,
      },
      {
        source: "/api/ads/:path*",
        destination: `${backend}/api/ads/:path*`,
      },
      {
        source: "/api/subscribers/export",
        destination: `${backend}/api/blog/admin/subscribers.csv`,
      },
      // The mail system's browser-facing routes (MAIL-BUILD-SPEC.md section 7). A face or Yes / No
      // tapped in a mail opens `${APP_URL}/api/mail/feedback?s=&a=&t=`, which records it and
      // redirects to /mail/feedback, whose comment box posts to /api/mail/feedback/comment;
      // /mail/unsubscribed posts the optional reason; the billing screen reads a personal offer
      // (session cookie) from /api/mail/offers/current. Only these: the Resend webhook and the
      // admin's mail routes are not reached through the site.
      {
        source: "/api/mail/feedback",
        destination: `${backend}/api/mail/feedback`,
      },
      {
        source: "/api/mail/feedback/comment",
        destination: `${backend}/api/mail/feedback/comment`,
      },
      {
        source: "/api/mail/unsubscribe-reason",
        destination: `${backend}/api/mail/unsubscribe-reason`,
      },
      {
        source: "/api/mail/offers/current",
        destination: `${backend}/api/mail/offers/current`,
      },
      // The email box on a job page, and the one-click opt-out in its mails.
      {
        source: "/api/mail/job-alerts",
        destination: `${backend}/api/mail/job-alerts`,
      },
      {
        source: "/api/mail/unsubscribe",
        destination: `${backend}/api/mail/unsubscribe`,
      },
      // /jobs/<slug> is a listing or a landing page (app/lib/landing/catalogue.ts). Both are cached
      // pages, but a landing page shares the address shape and needs its own route. Listing slugs
      // carry a mark no landing slug has (LANDING_SLUG above): older ones a long number, and since
      // 2026-11-05 a dash and eight random hex characters at the end (title-f42ba172, the backend's
      // jobSlug in jobAdminService.ts). Listings go to app/(pages)/(general)/jobs/[id]; a
      // one-segment slug with neither mark goes to jobs/landing/[slug], which shows the landing
      // page, or the listing when an admin wrote its slug by hand. Missing the second shape sent
      // every listing posted since Nov 5 there while it still rendered per request: ~19K function
      // runs in 12 hours (Vercel, 2026-11-21).
      //
      // ?page=N moves into the path (jobs/landing/[slug]/[page], jobs/[id]/[segment]/[page]): a
      // cached page may not read the query string, and reading it made every landing visit a
      // function run (~24K in 12 hours, Vercel, 2026-11-23). An array of rewrites is checked after
      // the filesystem's static routes but before its dynamic ones, so these win over jobs/[id].
      // Every one-segment landing goes through here: a static landing folder under /jobs would match
      // first and show page 1 for every ?page=, so there are none any more.
      {
        source: `/jobs/:slug(${LANDING_SLUG})`,
        has: PAGE_QUERY,
        destination: "/jobs/landing/:slug/:page",
      },
      {
        source: `/jobs/:slug(${LANDING_SLUG})`,
        destination: "/jobs/landing/:slug",
      },
      {
        // Not /jobs/p/N: that is the board's page N (beforeFiles below), which still carries ?page=N
        // when the afterFiles rules run, so this rule would send it on to a landing named "p".
        source: "/jobs/:id((?!p/)[^/]+)/:segment",
        has: PAGE_QUERY,
        destination: "/jobs/:id/:segment/:page",
      },
      // A company page or company landing with ?page=N (companies/[slug]/[page]), cached like the job
      // landings. /companies/top and the two visa lists are [slug] landings now, not static folders,
      // because a static folder matches before this rewrite and would show page 1 for every ?page=.
      {
        source: "/companies/:slug",
        has: PAGE_QUERY,
        destination: "/companies/:slug/:page",
      },
    ];
    // Checked before the filesystem: /blogs is a static route and the category pages are built at
    // deploy, so a rewrite after them would never see /blogs?page=2.
    const beforeFiles = [
      // /jobs?page=N is a cached page too (jobs/(main)/p/[page]): the open board's page N. With filters
      // the browser fetches the filtered list over it (JobsContainerForSearch), and a filtered list never
      // has more pages than the open board, except the archive, which stays on /jobs (page 1 plus the
      // fetch). Vercel allows at most 16 has/missing items, so the filters cannot be listed here.
      { source: "/jobs", has: PAGE_QUERY, missing: [{ type: "query", key: "status" }], destination: "/jobs/p/:page" },
      { source: "/blogs", has: PAGE_QUERY, destination: "/blogs/p/:page" },
      { source: "/blogs/category/:slug", has: PAGE_QUERY, destination: "/blogs/category/:slug/:page" },
    ];
    return { beforeFiles, afterFiles, fallback: [] };
  },
  // One rule for every path — pages, API routes and /public alike. Headers are matched
  // before the filesystem, so nothing here depends on how a route is implemented.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Two years, subdomains included. `preload` is deliberately NOT set: it is a
          // one-way commitment baked into browsers, and every subdomain of the apex has
          // to be serving https before it can be asked for.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          // SAMEORIGIN rather than DENY: the document print path builds a hidden
          // same-origin frame (app/lib/export/save.ts). Third-party framing — the
          // clickjacking case — is refused either way.
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          // Full URL to ourselves, origin only to anyone else, nothing over plain http.
          // Job and blog URLs carry slugs that need not travel to third parties.
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          // Report-only on purpose — see the note above CSP_REPORT_ONLY for exactly what
          // must be verified before this becomes Content-Security-Policy. As written it
          // blocks nothing; it only surfaces violations.
          {
            key: "Content-Security-Policy-Report-Only",
            value: CSP_REPORT_ONLY,
          },
        ],
      },
      // The print pages (app/print/*) — someone's CV, rendered for the PDF renderer
      // on the AI host — and the signed-in deep links to a document (app/open/*),
      // which answer with a file or a redirect to a signed storage link. Never
      // stored by any cache, never indexed, and no Referer on anything they load or
      // link to. After the rule above on purpose: when two rules set the same key,
      // the later one wins — and it also wins over a header the route sets itself,
      // which is why these are here rather than only in the handlers. (A dynamic
      // page's own Cache-Control is already private and no-store; this says so for
      // the edge too.)
      ...["/print/:path*", "/open/:path*"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      })),
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        hostname: "images.unsplash.com",
        pathname: "/**",
        protocol: "https",
        port: "",
      },
      {
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
        protocol: "https",
        port: "",
      },
      {
        hostname: "**.b-cdn.net",
        pathname: "/**",
        protocol: "https",
        port: "",
      },
      {
        hostname: "res.cloudinary.com",
        pathname: "/**",
        protocol: "https",
        port: "",
      },
    ],
  },
};

export default nextConfig;
