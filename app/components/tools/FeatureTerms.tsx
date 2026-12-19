import Link from "next/link";

export default function FeatureTerms({ resume = false }: { resume?: boolean }) {
  return (
    <p className="mt-3 text-xs font-normal leading-relaxed opacity-80">
      By using this feature, you agree to our{" "}
      <Link className="underline" href="/terms#tools">
        Terms
      </Link>
      .{resume && <> We keep a review copy for 30 days and may email you about this check or a demo.</>}{" "}
      <Link href={resume ? "/privacy-policy#resume-check" : "/privacy-policy"} className="underline">
        Privacy
      </Link>
    </p>
  );
}
