import type { FC, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A list that is always open: every row is there, and past a set height it scrolls in its own box, so
 * the screen stays short. Never a "Show more" (owner, 2026-12-31). `tall` is about fourteen rows, for
 * the list a screen is about; otherwise about eight. A `max-h-` in className overrides both.
 */
const ScrollList: FC<{ children: ReactNode; tall?: boolean; className?: string }> = ({ children, tall, className = "flex flex-col gap-1.5" }) => (
  // flex-none: in a box shorter than its list, rows would be squeezed to fit.
  <ol className={cn(tall ? "max-h-[472px]" : "max-h-[258px]", "overflow-y-auto [&>li]:flex-none", className)}>{children}</ol>
);

export default ScrollList;
