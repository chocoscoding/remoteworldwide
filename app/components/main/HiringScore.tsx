export default function HiringScore({ score = 100, overlay = false }: { score?: number; overlay?: boolean }) {
  const name = "Company Hiring Score: " + score + " out of 100";
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={
        "inline-grid shrink-0 place-items-center rounded-full align-middle font-bold tabular-nums " +
        (overlay ? "absolute -bottom-1 -right-1 size-[21px] text-[9px] ring-2 ring-white " : "size-8 text-xs ") +
        (score >= 80 ? "bg-emerald-700 text-white" : score >= 50 ? "bg-yellow-300 text-black" : "bg-red-700 text-white")
      }
    >
      {score}
    </span>
  );
}
