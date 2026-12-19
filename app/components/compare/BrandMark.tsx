import Image from "next/image";
import type { Rival } from "@/app/lib/compare/rivals";

// Use local site icons so comparing products never contacts the other sites.
// The adjacent product name is the accessible label.
export function BrandMark({ rival, size = 28 }: { rival?: Rival; size?: number }) {
  return (
    <Image
      src={rival ? `/compare/${rival.slug}.png` : "/LogoMini.svg"}
      alt=""
      width={size}
      height={size}
      unoptimized
      className="shrink-0 rounded-[22%] object-contain"
    />
  );
}
