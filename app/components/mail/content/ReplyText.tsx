import { Fragment, type FC } from "react";
import { replyBlocks, replyPieces, type ReplyPiece } from "@/app/lib/mail/replyMarks";
import { cn } from "@/lib/utils";

// An inbox reply as the person reads it: paragraphs, lists, bold, italic and links from the marks
// the founder typed (app/lib/mail/replyMarks.ts). Built from elements, never from HTML.

const Pieces: FC<{ pieces: ReplyPiece[] }> = ({ pieces }) => (
  <>
    {pieces.map((p, i) =>
      p.kind === "text" ? (
        <Fragment key={i}>{p.text}</Fragment>
      ) : p.kind === "strong" ? (
        <strong key={i}>{p.text}</strong>
      ) : p.kind === "em" ? (
        <em key={i}>{p.text}</em>
      ) : (
        <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className="underline">
          <Pieces pieces={p.pieces} />
        </a>
      ),
    )}
  </>
);

const ReplyText: FC<{ text: string; className?: string }> = ({ text, className }) => (
  <div className={cn("flex flex-col gap-3 break-words text-sm leading-relaxed", className)}>
    {replyBlocks(text).map((b, i) =>
      b.kind === "p" ? (
        <p key={i}>
          {b.lines.map((line, j) => (
            <Fragment key={j}>
              {j ? <br /> : null}
              <Pieces pieces={replyPieces(line)} />
            </Fragment>
          ))}
        </p>
      ) : b.kind === "ul" ? (
        <ul key={i} className="list-disc pl-5">
          {b.items.map((item, j) => (
            <li key={j}>
              <Pieces pieces={replyPieces(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <ol key={i} className="list-decimal pl-5">
          {b.items.map((item, j) => (
            <li key={j}>
              <Pieces pieces={replyPieces(item)} />
            </li>
          ))}
        </ol>
      ),
    )}
  </div>
);

export default ReplyText;
