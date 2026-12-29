import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

const PREVIEW_COUNT = 4;

type HomeListProps<T> = {
  items: T[];
  label: string;
  renderRow: (item: T) => ReactNode;
};

export default function HomeList<T>({ items, label, renderRow }: HomeListProps<T>) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const remaining = items.length - PREVIEW_COUNT;

  return (
    <>
      <div id={listId} className="flex flex-col divide-y divide-black/10">
        {(expanded ? items : items.slice(0, PREVIEW_COUNT)).map(renderRow)}
      </div>
      {remaining > 0 && (
        <button
          type="button"
          aria-controls={listId}
          aria-expanded={expanded}
          aria-label={expanded ? `Show less of the ${label} list` : `Show more ${label} (${remaining})`}
          onClick={() => setExpanded(open => !open)}
          className="mt-1 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-primary hover:bg-[#f3f4ee] focus-visible:outline-2 focus-visible:outline-primary">
          {expanded ? "Show less" : `Show more (${remaining})`}
          <ChevronDown aria-hidden className={expanded ? "size-4 rotate-180" : "size-4"} />
        </button>
      )}
    </>
  );
}
