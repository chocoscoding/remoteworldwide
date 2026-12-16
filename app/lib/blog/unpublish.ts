import type { Blog, EditableBlog } from "./types";

type PostApi = <T>(path: string, options?: { method: "PUT" | "PATCH" | "DELETE"; body?: Record<string, unknown> }) => Promise<T>;

// The writer API stores edits separately while a post is public. Take it
// offline first, then save that copy as a draft (which may be incomplete).
// A retry can resume a draft with a pending edit after an interrupted request.
export async function moveToDraft(id: string, api: PostApi, refresh: () => void): Promise<EditableBlog> {
  const path = "/posts/" + id;
  const current = await api<EditableBlog>("/posts/id/" + id);
  const pending = current.pendingEdit;
  let draft: Blog = current;
  if (current.status === "PUBLISHED") {
    const slug = pending?.slug;
    draft = await api<Blog>(path, {
      method: "PUT",
      body: { status: "DRAFT", ...(slug && slug !== current.slug ? { slug } : {}) },
    });
    refresh();
  }
  if (draft.status !== "DRAFT") throw new Error("The article is still published.");
  if (!pending) return { ...draft, pendingEdit: null, hasPendingEdit: false };

  const saved = await api<EditableBlog>(path + "/autosave", {
    method: "PATCH",
    body: {
      slug: draft.slug, title: pending.title, description: pending.description, content: pending.content,
      tags: pending.tags, authorIds: pending.authorIds, coverImage: pending.coverImage,
      category: pending.category ?? draft.category, featuredRank: pending.featuredRank,
      leadMagnetId: pending.leadMagnetId, ctaKey: pending.ctaKey,
      inlineOffers: pending.inlineOffers, autoCtas: pending.autoCtas,
    },
  });
  if (saved.status !== "DRAFT" || saved.pendingEdit?.updatedAt.getTime() !== pending.updatedAt.getTime()) {
    throw new Error("The article changed while it was being unpublished. Reload to see the latest version.");
  }
  // Only clear the old pending copy after the draft write succeeded.
  return api<EditableBlog>(path + "/pending", { method: "DELETE" });
}
