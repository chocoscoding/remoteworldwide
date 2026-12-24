import Link from "next/link";

export default function FeatureTerms({ resume = false }: { resume?: boolean }) {
  return (
    <p className="mt-3 text-xs font-normal leading-relaxed opacity-80">
      By using this feature, you agree to our{" "}
      <Link className="underline" href="/terms#tools">
        Terms and conditions
      </Link>
      .{" "}
      <Link href={resume ? "/privacy-policy#resume-check" : "/privacy-policy"} className="underline">
        Privacy
      </Link>
    </p>
  );
}
