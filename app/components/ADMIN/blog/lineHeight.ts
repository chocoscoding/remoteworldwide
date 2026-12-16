import type { Quill } from "react-quill-new";
import { LINE_SPACING } from "@/app/lib/blog/articleLayout";

export const LINE_HEIGHTS = LINE_SPACING.map(({ value }) => value).filter(Boolean);

let registered = false;

export function registerLineHeight(QuillClass: typeof Quill) {
  if (registered) return;
  registered = true;
  // parchment is Quill's own dependency, not the site's, so it is typed here by hand.
  const { ClassAttributor, Scope } = QuillClass.import("parchment") as {
    ClassAttributor: new (name: string, keyName: string, options: { scope: number; whitelist: string[] }) => object;
    Scope: { BLOCK: number };
  };
  const register = QuillClass.register.bind(QuillClass) as (defs: Record<string, object>, overwrite: boolean) => void;
  register({ "formats/note": new ClassAttributor("note", "ql-note", { scope: Scope.BLOCK, whitelist: ["tip"] }) }, true);
  register({ "formats/lineheight": new ClassAttributor("lineheight", "ql-line-height", { scope: Scope.BLOCK, whitelist: [...LINE_HEIGHTS] }) }, true);
}
