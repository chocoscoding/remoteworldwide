import { BoardPage, boardMetadata } from "./board";

// /jobs. Cached: see ./board.tsx.
export const revalidate = 3600; // boardCache in ./board.tsx; must be a literal.

export async function generateMetadata() {
  return boardMetadata(undefined);
}

export default function JobsPage() {
  return <BoardPage pageValue={undefined} />;
}
