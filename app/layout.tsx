import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Manrope } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { SessionProvider } from "next-auth/react";
import AuthSessionLogger from "./components/AuthSessionLogger";
import SessionWatch from "./components/SessionWatch";
import QueryProvider from "@/app/components/providers/QueryProvider";
import ActivityTracker from "@/app/components/providers/ActivityTracker";
import OriginGate from "@/app/components/auth/OriginGate";
import ApplyCheck from "@/app/components/main/job/ApplyCheck";
import { ToastContainer, Slide } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import SiteJsonLd from "./components/SiteJsonLd";
import { absoluteUrl, SITE_NAME, SITE_URL } from "./lib/seo";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Downtime from "./components/Downtime";
// import CookieConsent from "./components/consent/CookieConsent";
import ConsentScripts from "./components/consent/ConsentScripts";
import { holidayHatOn } from "./components/svg/HolidayHat";

const font = Manrope({
  subsets: ["latin-ext"],
  // 600: the home page heading (owner, 2026-11-14).
  weight: ["200", "300", "400", "500", "600", "700"],
});

// The Santa hat favicons in /holiday until the hat comes off (HolidayHat.tsx), then the usual ones.
const ICONS = holidayHatOn() ? "/holiday" : "";

export const metadata: Metadata = {
  // A page's own title gets the site name after it; one without keeps the plain name.
  title: { default: "Remote Worldwide", template: "%s | Remote Worldwide" },
  description: "Get worldwide remote jobs and get hired in no time! - With Remote Worldwide",
  icons: {
    icon: [
      { url: `${ICONS}/favicon.ico`, sizes: "any" },
      { url: `${ICONS}/favicon-16x16.png`, sizes: "16x16", type: "image/png" },
      { url: `${ICONS}/favicon-32x32.png`, sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: `${ICONS}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  metadataBase: new URL(SITE_URL),
  // No canonical here: every page without its own inherited "/", which told Google
  // those pages were copies of the homepage. The homepage sets "/" itself.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "Remote Worldwide",
    description: "Get worldwide remote jobs and get hired in no time!",
    images: [absoluteUrl("/api/og/job")],
  },
  twitter: {
    card: "summary_large_image",
    title: "Remote Worldwide",
    description: "Get worldwide remote jobs and get hired in no time!",
    images: [absoluteUrl("/api/og/job")],
  },
  keywords: ["job", "remote", "remote work", "remote worldwide", "work", "remote jobs", "tech jobs", "worldwide jobs"],
  // Search Console / Bing Webmaster ownership tags, from env so no token lives in the repo.
  // Unset prints nothing (a DNS record verifies just as well).
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  // AdSense site ownership (owner, 2026-10-29): a tag on every page that loads nothing. The ad
  // script itself still loads only where an ad box renders (app/components/main/GoogleAd.tsx).
  other: { "google-adsense-account": "ca-pub-6630162015653294" },
};

// Light only: tells browsers (and the ones that darken pages on their own) not to restyle the site.
export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#ffffff",
};

// Server-only, so the banner costs nothing until there is an incident. Setting
// it needs an env change and a redeploy; if you ever need it without one, read
// it here from Edge Config or the backend's /api/status instead.
const downtimeMessage = process.env.DOWNTIME_MESSAGE?.trim();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Google Analytics loads from ConsentScripts (in <body>), and only after someone accepts
            analytics cookies. Hotjar is not used; its old snippet stays here, commented, for reference. */}
        {/* <Script
          strategy="afterInteractive"
          id="hotjar">
          {`(function(h,o,t,j,a,r){
        h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
        h._hjSettings={hjid:6481023,hjsv:6};
        a=o.getElementsByTagName('head')[0];
        r=o.createElement('script');r.async=1;
        r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;
        a.appendChild(r);
    })(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
        </Script> */}
      </head>
      <body className={`${font.className} antialiased`}>
        {/* Cookieless, so they need no consent. */}
        <Analytics />
        <SpeedInsights />
        <ConsentScripts gaId={process.env.GOOGLE_ANALYTICS_TOKEN || undefined} />
        <SiteJsonLd />
        <NextTopLoader color="#000000" shadow="0 0 10px #000000,0 0 5px #000000" showSpinner={false} />
        {downtimeMessage && <Downtime message={downtimeMessage} />}
        <ToastContainer
          className={"z-50"}
          position="bottom-right"
          toastClassName={"!bg-primary"}
          stacked={true}
          autoClose={4000}
          hideProgressBar={true}
          newestOnTop={true}
          closeOnClick
          pauseOnHover
          draggable
          theme="dark"
          transition={Slide}
        />
        {/* Asks the backend once per page load, not every time a tab comes back into view: each of
            those was a /api/auth/session call against the visitor's budget there. Signing in or out
            still reaches every open tab (next-auth tells the others itself). */}
        <SessionProvider refetchOnWindowFocus={false}>
          <AuthSessionLogger />
          {/* The backend is the authority: when it refuses this tab's session, the tab signs out. */}
          <SessionWatch />
          <ActivityTracker />
          {/* Signed in without a country: a pop-up that blocks the site until it is answered. */}
          <OriginGate />
          {/* Inside SessionProvider so anything that reads the session is
              available to queries; outside everything else so one cache serves
              the whole app. */}
          <QueryProvider>
            {children}
            {/* "Did you apply?", once someone is back from a job's application page. */}
            <ApplyCheck />
          </QueryProvider>
        </SessionProvider>
        {/* <CookieConsent /> */}
      </body>
    </html>
  );
}
