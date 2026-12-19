import Link from "next/link";
import { Bookmark, ListChecks, Files, Mic, Check } from "lucide-react";
export default function AccountLayout({ signup = false, children }: { signup?: boolean; children: React.ReactNode }) {
  return (
    <main className="rw-public py-10 md:py-20">
      <div className="rw-split mx-auto max-w-[1160px] px-5 rw-account">
        {children}
        <aside>
          <small className="rw-kicker">{signup ? "Start on Free" : "Inside your account"}</small>
          <h1 className="!text-[clamp(30px,3.2vw,46px)] mb-6">
            {signup ? "Everything you need to start applying." : "Your whole search, in one place."}
          </h1>
          {signup ? (
            <>
              <ul className="grid gap-3">
                {[
                  "Browse remote jobs and save openings",
                  "Autofill applications with the extension",
                  "Track applications and replies",
                  "Create a resume and cover letter",
                  "15 AI credits each month",
                ].map((v) => (
                  <li key={v} className="flex gap-3 items-center font-semibold">
                    <Check className="bg-secondary p-1 rounded border border-primary" size={21} />
                    {v}
                  </li>
                ))}
              </ul>
              <p className="mt-8 border-t pt-5">
                Upgrade when your search picks up.{" "}
                <Link href="/pricing" className="font-semibold underline">
                  See plans
                </Link>
              </p>
            </>
          ) : (
            <ul>
              {(
                [
                  [Bookmark, "Saved jobs", "Return to roles you bookmarked on the board."],
                  [ListChecks, "Application tracker", "Every application by stage."],
                  [Files, "Resumes and cover letters", "Your versions for each job."],
                  [Mic, "Mock interviews", "Practise out loud and get feedback."],
                ] as const
              ).map(([Icon, name, caption]) => (
                <li className="flex items-center gap-4 py-4 border-b border-primary/15" key={name}>
                  <Icon className="bg-white rounded-lg border size-10 p-2" />
                  <div>
                    <b>{name}</b>
                    <p className="text-sm text-primary/75">{caption}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  );
}
