import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How we list jobs",
  description: "Where our job listings come from, how to interpret location and salary information, and how to report a correction.",
  alternates: { canonical: "/how-we-list-jobs" },
};

export default function HowWeListJobs() {
  return <div className="rw-doc">
 <div className="mx-auto max-w-[1120px] px-5 py-14 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] gap-14">
 <nav aria-label="On this page" className="mb-8 lg:sticky lg:top-24 lg:self-start">
 <small className="rw-kicker">On this page</small><ol><li><a href="#policy-0">Where the information comes from</a></li><li><a href="#policy-1">Check eligibility before tailoring your resume</a></li><li><a href="#policy-2">Compare the offer without filling in the gaps</a></li><li><a href="#policy-3">Report a correction</a></li></ol>
 <p className="border-t mt-6 py-4"><Link href="/privacy-policy">Privacy Policy</Link><Link href="/terms">Terms</Link></p></nav>
 <main>
    <p className="text-sm font-semibold uppercase tracking-wide">Remote Worldwide</p>
    <h1 className="mt-3 text-4xl font-semibold">How we list jobs</h1>
    <p className="mt-6 text-lg leading-8">We bring remote job postings together with tools for preparing and tracking applications. We are a job discovery service; the employer decides who is eligible, how applications are assessed and whether a role is still open.</p>
    <section id="policy-0" className="mt-10 space-y-4 leading-7 scroll-mt-24">
      <h2 className="text-2xl font-semibold">Where the information comes from</h2>
      <p>Listings include descriptions supplied by employers or published on their careers pages and application systems. The source link on a listing takes you to its application page. Employer descriptions belong to their respective owners. Any application notes we add are guidance from Remote Worldwide, not additional requirements from the employer.</p>
      <p>Our listings are not a guarantee that we have independently verified every employer, benefit or hiring claim. A listing can change at its source before our copy is updated. Read the source before applying, and report a mismatch using the contact below.</p>
    </section>
    <section id="policy-1" className="mt-10 space-y-4 leading-7 scroll-mt-24">
      <h2 className="text-2xl font-semibold">Check eligibility before tailoring your resume</h2>
      <p>Remote describes a work arrangement. It does not automatically mean that an employer can hire in every country. Check three separate things: where you may live, which hours you must work, and whether any office attendance is required.</p>
      <ul className="list-disc space-y-3 pl-6">
        <li><strong>Country or region:</strong> look for residency, work authorization and payroll restrictions. If location is not specified, ask the employer; do not assume worldwide eligibility.</li>
        <li><strong>Time zones:</strong> distinguish living within a stated range from providing a few hours of overlap. For example, a role limited to GMT+0 through GMT−8 does not establish that someone living in GMT+1 is eligible. Ask whether the restriction concerns residence or working hours.</li>
        <li><strong>Hybrid work:</strong> confirm the office location and expected attendance. A remote/hybrid label is not a promise that all work can be done from home.</li>
      </ul>
    </section>
    <section id="policy-2" className="mt-10 space-y-4 leading-7 scroll-mt-24">
      <h2 className="text-2xl font-semibold">Compare the offer without filling in the gaps</h2>
      <p>A salary range needs a currency, a pay period and any location or experience conditions to be comparable. A dollar sign alone may not identify the currency. Ask whether the amount is base pay or includes commission, and whether the contract is employment or independent contracting.</p>
      <p>Benefits listed by an employer may depend on country or contract type. Work authorization requirements do not establish that visa sponsorship is available. Only treat sponsorship as offered when the employer explicitly says so.</p>
      <p>Our resume match score compares your resume with the posting. It is not the employer’s internal ATS score and cannot guarantee an interview. Use it to identify missing evidence, not to add experience you do not have.</p>
    </section>
    <section id="policy-3" className="mt-10 space-y-4 leading-7 scroll-mt-24">
      <h2 className="text-2xl font-semibold">Report a correction</h2>
      <p>Email <a className="underline" href="mailto:contact@remoteworldwide.net">contact@remoteworldwide.net</a> with the listing URL, the detail that looks wrong and a link to the employer’s current posting. You can also report a closed role or a concern about the application destination.</p>
      <Link className="inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white" href="/jobs">Browse remote jobs</Link>
    </section>
  </main></div></div>;
}
