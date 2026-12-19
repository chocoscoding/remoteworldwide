import OpeningsFlame from "./main/OpeningsFlame";
import ToolCarousel from "./main/ToolCarousel";
import Link from "next/link";
import Globe from "./Globe";
import { HomeJobSearch } from "./main/CountryPicker";

export default function Header({ count }: { count?: number | null }) {
  return (
    <>
      <section className="rw-hero">
        <div className="rw-globe" aria-hidden>
          <Globe />
        </div>
        <div className="rw-wrap relative">
          <Link href="/jobs" className="rw-pill">
            {count == null ? "Browse open positions" : count.toLocaleString("en-US") + " open positions"} <OpeningsFlame />
          </Link>
          <h1>
            Your next remote
            <br />
            interview, <mark>guaranteed.</mark>
          </h1>
          <p>
            Find remote jobs that hire where you live. On Pro, track 50 tailored applications in 60 days. If none leads to an
            interview, Pro stays free until one does.
          </p>
          <HomeJobSearch />
        </div>
      </section>
      <ToolCarousel />
    </>
  );
}
