"use client";
import HiringScore from "./HiringScore";
import Image from "next/image";
import { useState } from "react";

export default function CompanyLogo({
  name,
  logo,
  size = 44,
  className = "size-11",
  trustScore,
}: {
  name: string;
  logo?: string | null;
  size?: number;
  className?: string;
  trustScore?: number;
}) {
  const [failed, setFailed] = useState<string>();
  const style = "shrink-0 rounded-full border border-primary/20 " + className;
  const mark =
    !logo || failed === logo ? (
      <span aria-hidden="true" className={style + " grid place-items-center bg-primary text-white font-extrabold"}>
        {name.trim().charAt(0).toUpperCase()}
      </span>
    ) : (
      <Image
        src={logo}
        alt=""
        width={size}
        height={size}
        className={style + " bg-white object-contain"}
        onError={() => setFailed(logo)}
      />
    );
  if (trustScore === undefined) return mark;
  return (
    <span className="relative inline-flex shrink-0 self-start">
      {mark}
      <HiringScore score={trustScore} overlay />
    </span>
  );
}
