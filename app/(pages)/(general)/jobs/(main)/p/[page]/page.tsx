import { BoardPage, boardMetadata } from "../../board";

// /jobs?page=N (the open board's page N; filters are fetched over it in the browser), rewritten here
// by next.config.mjs (a cached page may not read the query string). Never linked: /jobs/p/N redirects back to /jobs?page=N.
export const revalidate = 3600; // boardCache in ../../board.tsx; must be a literal.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props) {
  return boardMetadata((await params).page);
}

export default async function Page({ params }: Props) {
  return <BoardPage pageValue={(await params).page} />;
}
