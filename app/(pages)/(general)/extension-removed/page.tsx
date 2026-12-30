import type { Metadata } from "next";
import Reasons from "./Reasons";

// Chrome opens this page when someone removes the browser extension (the extension's setUninstallURL,
// rwwextension src/background/usage.ts). It counts the removal, and asks why in one press.
export const metadata: Metadata = {
  title: "The extension is removed",
  description: "The Remote Worldwide browser extension has been removed.",
  robots: { index: false, follow: false },
};

export default function ExtensionRemovedPage() {
  return (
    <div className="bg-[#f9f8f1] text-primary">
      <section className="mx-auto min-h-[70vh] max-w-[720px] px-4 py-16 md:py-24">
        <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">The extension is removed.</h1>
        <p className="mt-4 max-w-[520px] text-base leading-relaxed text-primary/70 md:text-lg">What made you remove it? One press is enough.</p>
        <Reasons />
      </section>
    </div>
  );
}
