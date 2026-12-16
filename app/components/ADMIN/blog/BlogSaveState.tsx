"use client";

import type { FC } from "react";
import type { BlogSaveStatus } from "./useBlogAutosave";

const STATUS_TEXT: Record<BlogSaveStatus["kind"], string> = {
  idle: "Not saved yet",
  saving: "Saving…",
  saved: "Saved to draft",
  error: "Couldn't save",
};

const BlogSaveState: FC<{
  status: BlogSaveStatus;
  onRetry: () => void;
  savedLabel?: string;
}> = ({ status, onRetry, savedLabel }) => (
  <div className="writing-save" data-error={status.kind === "error" || undefined}>
    <span role="status" aria-live="polite">
      {status.kind === "saved" && savedLabel ? savedLabel : STATUS_TEXT[status.kind]}
    </span>
    {status.kind === "error" && <button type="button" onClick={onRetry} title={status.message}>Retry</button>}
  </div>
);

export default BlogSaveState;
