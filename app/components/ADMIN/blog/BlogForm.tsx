"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FC, type MouseEvent, type SyntheticEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Select from "react-select";
import { CldUploadWidget } from "next-cloudinary";
import type { Quill, RangeStatic } from "react-quill-new";
import { closeUploadWidget, hostInlineImages, uploadImage } from "./uploadWidget";
import { TagsInput } from "react-tag-input-component";
import { toast } from "react-toastify";
import { ArrowDown, ArrowUp, BookOpen, Camera, Eye, Monitor, PenLine, Smartphone, Trash2, X } from "lucide-react";
import type { Author, EditableBlog, PublishField } from "@/app/lib/blog/types";
import type { Option } from "@/types/main";
import { deleteBlog, discardBlogEdit, publishBlog, unpublishBlog, type BlogInput } from "@/libs/query";
import { previewBlog } from "@/libs/blog-admin";
import { actionErrorMessage } from "@/app/lib/auth/action-error";
import { quillToolbarOptions } from "@/libs/quillconfig";
import { BLOG_CATEGORIES, categoryBySlug, inferCategory } from "@/app/lib/blog/categories";
import { slugifyTitle } from "@/app/lib/blog/slug";
import { normalizeEditorHtml } from "@/app/lib/blog/editorHtml";
import { AUTO, DEFAULT_INLINE_OFFERS, effectiveInlineOffers, offerToken, parseOfferToken, type OfferRef } from "@/app/lib/blog/offers";
import { articleBlocks, outlineLevel } from "@/app/lib/blog/articleLayout";
import TableOfContents from "@/app/components/blog/TableOfContents";
import Article from "@/app/components/blog/Article";
import NoImage from "@/app/components/blog/NoImage";
import { canRedo, canUndo, record, redo, settle, startHistory, undo, type History } from "@/app/lib/dashboard/resume/history";
import { changeIndex, typingStep, type DeltaOp } from "@/app/lib/blog/undoSteps";
import { cn } from "@/lib/utils";
import BlogSaveState from "./BlogSaveState";
import { useBlogAutosave } from "./useBlogAutosave";
import QuillEditor, { type QuillRef } from "./QuillEditor";
import TableBar from "./TableBar";
import { softBreakMatcher, tableEnterBinding } from "./softBreak";
import { ADMIN_HINT, ADMIN_LABEL } from "./OfferTargeting";
import "@/app/components/blog/post.css";
import "./writer.css";

export interface BlogFormProps {
  authors: Author[];
  me: Author | null;
  magnets: { id: string; slug: string; title: string }[];
  ctas: { key: string; name: string }[];
  blog?: EditableBlog;
}

type Preview = Awaited<ReturnType<typeof previewBlog>>;

const SELECT_THEME = (theme: import("react-select").Theme) => ({ ...theme, borderRadius: 6, colors: { ...theme.colors, primary25: "#e5e5e5", primary: "black" } });
const AUTO_OPTION: Option = { value: "", label: "Auto (category → tags → site default)" };
// The backend's NO_CTA (offerTargeting.ts): the post ends without a product CTA.
const NO_CTA_OPTION: Option = { value: "none", label: "None (no closing CTA)" };

function markerSummary(html: string): { cta: string[]; magnet: string[] } {
  const out = { cta: [] as string[], magnet: [] as string[] };
  for (const m of html.matchAll(/\[\[\s*(cta|magnet|lead-magnet|leadmagnet)\s*(?::\s*([a-z0-9-]+))?\s*\]\]/gi)) {
    (m[1].toLowerCase() === "cta" ? out.cta : out.magnet).push(m[2] ? m[2].toLowerCase() : "auto");
  }
  return out;
}

type View = "editor" | "edited" | "live";

const ViewToggle: FC<{ view: View; loading: View | null; hasLive: boolean; onChange: (v: View) => void }> = ({ view, loading, hasLive, onChange }) => (
  <div role="tablist" aria-label="Mode" className="writing-modes">
    {(
      [
        ...(hasLive ? [{ v: "live", label: "Article", Icon: BookOpen } as const] : []),
        { v: "editor", label: "Editor", Icon: PenLine },
        { v: "edited", label: "Preview", Icon: Eye },
      ] as const
    ).map((t) => {
      const on = view === t.v;
      return (
        <button
          key={t.v}
          type="button"
          role="tab"
          aria-selected={on}
          aria-label={t.label}
          disabled={loading !== null}
          onClick={() => onChange(t.v)}
          title={t.v === "live" ? "Preview live" : t.v === "edited" ? "Preview edited" : "Editor"}>
          <t.Icon size={16} />
          <span>{loading === t.v ? "Loading…" : t.label}</span>
        </button>
      );
    })}
  </div>
);

const authorOption = (a: Author): Option => ({ value: a.id, label: a.name });

// A quote, list or code block that starts or ends the post has no plain line beyond it, so
// the cursor can't leave it. These add one: arrow Up/Down at its edge, or a click below it.
const BLOCK_FORMATS = ["blockquote", "list", "code-block", "note"];
const PLAIN_LINE = { note: false, blockquote: false, list: false, "code-block": false };

function addPlainLine(quill: Quill, at: "start" | "end") {
  const index = at === "start" ? 0 : quill.getLength() - 1;
  quill.insertText(index, "\n", "user");
  const line = at === "start" ? 0 : index + 1;
  quill.formatLine(line, 1, PLAIN_LINE, "user");
  quill.setSelection(line, 0, "user");
}

function exitTrailingBlock(quill: Quill, e: MouseEvent<HTMLDivElement>) {
  const last = quill.root.lastElementChild;
  if (e.target !== quill.root || !last || e.clientY <= last.getBoundingClientRect().bottom) return;
  const format = quill.getFormat(quill.getLength() - 1, 1);
  if (!BLOCK_FORMATS.some((f) => format[f])) return;
  e.preventDefault();
  addPlainLine(quill, "end");
}

type LineContext = { offset: number; line: { length(): number } };

// Arrow bindings: return true to let the caret move normally (a line exists beyond, or the
// caret isn't on the block's first/last visual row of a wrapped line).
function leaveBlockUp(this: { quill: Quill }, range: RangeStatic, context: LineContext) {
  if (range.index - context.offset !== 0) return true;
  const caret = this.quill.getBounds(range.index);
  const top = this.quill.getBounds(0);
  if (!caret || !top || caret.top > top.top + 2) return true;
  addPlainLine(this.quill, "start");
  return false;
}

function leaveBlockDown(this: { quill: Quill }, range: RangeStatic, context: LineContext) {
  const end = range.index - context.offset + context.line.length() - 1;
  if (end !== this.quill.getLength() - 1) return true;
  const caret = this.quill.getBounds(range.index);
  const bottom = this.quill.getBounds(end);
  if (!caret || !bottom || caret.top < bottom.top - 2) return true;
  addPlainLine(this.quill, "end");
  return false;
}

/** Puts images on their own line at `range` (replacing any selected text) and moves the cursor past them. */
function insertImages(quill: Quill, range: RangeStatic, urls: string[]) {
  if (range.length > 0) quill.deleteText(range.index, range.length, "user");
  let index = Math.min(range.index, quill.getLength() - 1);
  if (quill.getLine(index)[1] > 0) {
    quill.insertText(index, "\n", "user");
    index += 1;
  }
  for (const url of urls) {
    quill.insertEmbed(index, "image", url, "user");
    index += 1;
  }
  if (quill.getText(index, 1) !== "\n") quill.insertText(index, "\n", "user");
  quill.setSelection(Math.min(index + 1, quill.getLength() - 1), 0, "user");
}

/**
 * After an undo or redo, puts the caret where the body changed (app/lib/blog/undoSteps.ts). Runs after
 * react-quill's own restore (a microtask once it has swapped the body in), which keeps the old position
 * number. Nothing moves when the step was outside the body, a title or a tag.
 */
function caretToChange(quillRef: QuillRef, before: ReturnType<Quill["getContents"]> | undefined) {
  if (!before) return;
  window.setTimeout(() => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;
    const index = changeIndex(before.diff(quill.getContents()).ops);
    if (index !== null) quill.setSelection(Math.min(index, quill.getLength() - 1), 0, "api");
  }, 0);
}

/** Everything the writer edits, as one value: a point in the undo history and what autosave sends. */
interface Draft {
  title: string;
  slug: string;
  slugTouched: boolean;
  description: string;
  tags: string[];
  content: string;
  coauthorIds: string[];
  coverImage: string;
  category: string;
  featuredRank: string;
  leadMagnetId: string;
  ctaKey: string;
  offers: OfferRef[];
}

/** One version of the post as Preview renders it. */
interface Version {
  title: string;
  slug: string;
  description: string;
  content: string;
  coverImage: string;
  tags: string[];
  category: string;
  leadMagnetId: string | null;
  ctaKey: string | null;
  inlineOffers: string[];
  authorIds: string[];
}

const FIELD_ERRORS: Record<PublishField, string> = {
  title: "Add a title",
  description: "Add a description",
  tags: "Add at least one tag",
  content: "Write the post",
  authors: "Pick an author",
  coverImage: "Upload a cover image",
};

// Typing in these folds into one undo step per pause; everything else is a step of its own.
// The body cuts its steps finer, a word or one action each (changeContent below).
const TYPING_FIELDS = new Set<keyof Draft>(["title", "slug", "description"]);
const TYPING_PAUSE_MS = 700;
// Steps kept each way. A word each makes them small, so the blog keeps more than the resume's 100.
const UNDO_STEPS = 300;

/** A draft's slug that is still just its title's (or the placeholder), so it should keep following the title. */
function followsTitle(slug: string, title: string) {
  if (slug.startsWith("untitled-")) return true;
  const base = slugifyTitle(title || "post");
  return slug === base || new RegExp(`^${base}-\\d+$`).test(slug);
}

function draftOf(blog: EditableBlog | undefined): Draft {
  const offers = (tokens: string[]) => tokens.flatMap((t) => parseOfferToken(t) ?? []);
  if (!blog) {
    return {
      title: "",
      slug: "",
      slugTouched: false,
      description: "",
      tags: [],
      content: "",
      coauthorIds: [],
      coverImage: "",
      category: "",
      featuredRank: "",
      leadMagnetId: "",
      ctaKey: "",
      offers: offers(DEFAULT_INLINE_OFFERS),
    };
  }
  const p = blog.pendingEdit;
  const v = p ?? blog;
  const slug = p?.slug ?? blog.slug;
  return {
    title: v.title,
    slug,
    slugTouched: blog.status === "PUBLISHED" ? slug !== blog.slug : !followsTitle(blog.slug, blog.title),
    description: v.description,
    tags: v.tags,
    content: articleBlocks(v.content, v.title),
    coauthorIds: v.authorIds.slice(1),
    coverImage: v.coverImage,
    category: v.category ?? "",
    featuredRank: v.featuredRank ? String(v.featuredRank) : "",
    leadMagnetId: v.leadMagnetId ?? "",
    ctaKey: v.ctaKey ?? "",
    offers: p ? offers(p.inlineOffers) : effectiveInlineOffers(blog),
  };
}

const BlogForm: FC<BlogFormProps> = ({ authors, me, magnets, ctas, blog }) => {
  const router = useRouter();
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const unpublishDialog = useRef<HTMLDialogElement>(null);
  const [unpublishError, setUnpublishError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const quillRef: QuillRef = useRef(null);
  const imagePicker = useRef<HTMLButtonElement>(null);
  const editorWrap = useRef<HTMLDivElement>(null);
  const imageRange = useRef<RangeStatic | null>(null);
  const hostedImages = useRef(new Map<string, string>());
  const byId = useMemo(() => new Map(authors.map((a) => [a.id, a])), [authors]);

  // Memoised: react-quill rebuilds the editor whenever `modules` changes, and new handler
  // functions each render would count as a change. Handlers only touch refs.
  const quillModules = useMemo(
    () => ({
      toolbar: {
        container: quillToolbarOptions,
        handlers: {
          // The same Cloudinary widget as the cover image: upload, paste a link, or search Unsplash.
          image() {
            const quill = quillRef.current?.getEditor();
            if (!quill) return;
            imageRange.current = quill.getSelection(true);
            imagePicker.current?.click();
          },
        },
      },
      keyboard: {
        bindings: {
          "leave block up": { key: "ArrowUp", collapsed: true, format: BLOCK_FORMATS, handler: leaveBlockUp },
          "leave block down": { key: "ArrowDown", collapsed: true, format: BLOCK_FORMATS, handler: leaveBlockDown },
          "table enter": tableEnterBinding,
          "leave empty callout": {
            key: "Enter", collapsed: true, empty: true, format: ["note"],
            handler(this: { quill: Quill }) { this.quill.format("note", false, "user"); },
          },
        },
      },
      clipboard: { matchers: [softBreakMatcher] },
      table: true,
      uploader: {
        mimetypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
        // Pasted and dropped images go to Cloudinary; Quill's default inlines them as base64, which posts can't show.
        handler(this: { quill: Quill }, range: RangeStatic, files: File[]) {
          const quill = this.quill;
          toast
            .promise(Promise.all(files.map((file) => uploadImage(file))), { pending: "Uploading image…", success: "Image added", error: "Image upload failed" })
            .then((urls) => insertImages(quill, range, urls))
            .catch(() => undefined);
        },
      },
    }),
    [],
  );

  // The post as the server last returned it: its live fields, status and any edited version.
  const [post, setPost] = useState<EditableBlog | null>(blog ?? null);
  const [publisher] = useState<Author | null>(() => (blog ? (byId.get(blog.authorIds[0]) ?? null) : me));
  const [history, setHistory] = useState<History<Draft>>(() => startHistory(draftOf(blog)));
  const touched = useRef(false);
  const draft = history.present;
  const { title, description, tags, content: text, coverImage, category, featuredRank, leadMagnetId, ctaKey, offers } = draft;
  const coauthors = useMemo(() => draft.coauthorIds.flatMap((id) => byId.get(id) ?? []), [draft.coauthorIds, byId]);

  const [errors, setErrors] = useState<Partial<Record<PublishField, string>>>({});
  const [operation, setOperation] = useState<"publish" | "unpublish" | "delete" | "discard" | null>(null);
  const busy = operation !== null;
  const [view, setView] = useState<View>("editor");
  const [preview, setPreview] = useState<{ version: Version; offers: Preview } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addingAuthors, setAddingAuthors] = useState(false);
  const [phone, setPhone] = useState(false);
  const outline = useMemo(() => {
    const headings = Array.from(text.matchAll(/<h([23])(?:\s[^>]*)?>([\s\S]*?)<\/h\1>/gi), (match, i) => ({
      id: "draft-" + i,
      level: Number(match[1]) as 2 | 3,
      text: normalizeEditorHtml(match[2].replace(/<[^>]+>/g, "")).replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim(),
    }));
    const level = outlineLevel(headings.map((heading) => heading.level));
    return headings.filter((heading) => heading.level === level);
  }, [text]);
  const [previewing, setPreviewing] = useState<View | null>(null);

  const status = post?.status ?? "DRAFT";
  const published = status === "PUBLISHED";

  // Lists compare by value: the tags input re-sends its list on mount, which is not an edit.
  const set = <K extends keyof Draft>(key: K, value: Draft[K], group: string | null = TYPING_FIELDS.has(key) ? key : null) => {
    const current = history.present[key];
    if (Object.is(current, value) || (Array.isArray(value) && JSON.stringify(current) === JSON.stringify(value))) return;
    touched.current = true;
    setHistory((h) => record(h, { ...h.present, [key]: value }, group, UNDO_STEPS));
  };

  // The body's undo steps (app/lib/blog/undoSteps.ts): a word of typing, a run of deletes, or one action
  // (bold, a link, a paste, an image, a table change). Compared inside the update, so two quick keys
  // before a render can't be judged against a stale body.
  const changeContent = (value: string, ops: readonly DeltaOp[], source: string) => {
    // Only the writer's own edits are steps. Quill reshaping HTML it was handed (on load, or after an
    // undo) just keeps the snapshot in step, so it never becomes an undo step.
    if (source !== "user") {
      setHistory((h) => (h.present.content === value ? h : { ...h, present: { ...h.present, content: value } }));
      return;
    }
    touched.current = true;
    const typing = typingStep(ops);
    setHistory((h) => {
      if (h.present.content === value) return h;
      const next = { ...h.present, content: value };
      if (!typing) return record(h, next, null, UNDO_STEPS);
      const moved = record(h, next, `content:${typing.kind}`, UNDO_STEPS);
      return typing.kind === "insert" && typing.endsWord ? settle(moved, UNDO_STEPS) : moved;
    });
  };

  // A typing pause closes the run, so the next keystroke starts a new undo step.
  useEffect(() => {
    if (history.pending === null) return;
    const timer = window.setTimeout(() => setHistory((h) => settle(h, UNDO_STEPS)), TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [history]);

  const doUndo = useCallback(() => {
    const before = quillRef.current?.getEditor().getContents();
    setHistory((h) => undo(h, UNDO_STEPS));
    caretToChange(quillRef, before);
  }, []);
  const doRedo = useCallback(() => {
    const before = quillRef.current?.getEditor().getContents();
    setHistory((h) => redo(h, UNDO_STEPS));
    caretToChange(quillRef, before);
  }, []);

  // One undo stack for the whole form, the rich-text body included: the keys are
  // taken before the focused input (or Quill's own history) can act on them.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      const isUndo = key === "z" && !e.shiftKey;
      const isRedo = (key === "z" && e.shiftKey) || key === "y";
      if (!isUndo && !isRedo) return;
      const target = e.target as HTMLElement | null;
      if (deleteDialog.current?.open || unpublishDialog.current?.open || target?.closest('[role="dialog"], iframe')) return;
      e.preventDefault();
      e.stopPropagation();
      if (isUndo) doUndo();
      else doRedo();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [doUndo, doRedo]);

  const categoryOptions: Option[] = BLOG_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }));
  const magnetOptions: Option[] = [AUTO_OPTION, ...magnets.map((m) => ({ value: m.id, label: m.title }))];
  const ctaOptions: Option[] = [AUTO_OPTION, NO_CTA_OPTION, ...ctas.map((c) => ({ value: c.key, label: c.name }))];
  const coauthorOptions = authors.filter((a) => a.id !== publisher?.id).map(authorOption);
  const suggested = useMemo(() => (category ? null : inferCategory(tags)), [category, tags]);
  const chosenCategory = category || suggested?.slug || "job-search";
  const markers = useMemo(() => markerSummary(normalizeEditorHtml(text)), [text]);
  const effectiveSlug = useMemo(() => {
    if (draft.slugTouched && draft.slug.trim()) return slugifyTitle(draft.slug);
    if (post && (published || post.publishedAt)) return post.slug;
    return title.trim() ? slugifyTitle(title) : (post?.slug ?? "");
  }, [draft.slug, draft.slugTouched, published, post, title]);
  const slugChanged = published && Boolean(post) && effectiveSlug !== post?.slug;
  const handPlaced = markers.cta.length + markers.magnet.length > 0;
  const allAuthors = publisher ? [publisher, ...coauthors] : coauthors;

  const toPayload = useCallback(
    async (d: Draft): Promise<Partial<BlogInput>> => ({
      title: d.title,
      description: d.description,
      tags: d.tags,
      authorIds: [...(publisher ? [publisher.id] : []), ...d.coauthorIds],
      coverImage: d.coverImage,
      slug: d.slugTouched && d.slug.trim() ? slugifyTitle(d.slug) : post?.status === "DRAFT" && post.publishedAt ? post.slug : undefined,
      category: d.category || inferCategory(d.tags)?.slug || "job-search",
      featuredRank: d.featuredRank ? Number(d.featuredRank) : null,
      leadMagnetId: d.leadMagnetId || null,
      ctaKey: d.ctaKey || null,
      inlineOffers: d.offers.map(offerToken),
      autoCtas: false,
      // Before the server action: base64 images would be dropped on the page, and can exceed its 1MB body limit.
      content: await hostInlineImages(normalizeEditorHtml(d.content), hostedImages.current),
    }),
    [publisher, post?.status, post?.publishedAt, post?.slug],
  );

  const autosave = useBlogAutosave({
    id: blog?.id ?? null,
    snapshot: draft,
    pristine: !touched.current,
    toPayload,
    onSaved: (saved, created) => {
      setPost(saved);
      // The draft now exists: later loads (a refresh, the back button) open it rather than a blank form.
      if (created) window.history.replaceState(null, "", `/heroshima/blogs/${saved.id}/edit`);
    },
  });

  const notUpdated = published && (Boolean(post?.hasPendingEdit) || autosave.dirty);

  const offerLabel = (o: OfferRef) => {
    if (o.kind === "cta") return o.ref === AUTO ? "Auto: the product CTA" : (ctas.find((c) => c.key === o.ref)?.name ?? `CTA "${o.ref}"`);
    return o.ref === AUTO ? "Auto: the sidebar offer" : (magnets.find((m) => m.slug === o.ref)?.title ?? `Download "${o.ref}"`);
  };
  const addOffer = (o: OfferRef) => set("offers", [...offers, o]);
  const removeOffer = (i: number) => set("offers", offers.filter((_, j) => j !== i));
  const moveOffer = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= offers.length) return;
    const next = [...offers];
    [next[i], next[j]] = [next[j], next[i]];
    set("offers", next);
  };

  const editedVersion = (): Version => ({
    title,
    slug: effectiveSlug,
    description,
    content: text,
    coverImage,
    tags,
    category: chosenCategory,
    leadMagnetId: leadMagnetId || null,
    ctaKey: ctaKey || null,
    inlineOffers: offers.map(offerToken),
    authorIds: allAuthors.map((a) => a.id),
  });

  const liveVersion = (p: EditableBlog): Version => ({
    title: p.title,
    slug: p.slug,
    description: p.description,
    content: p.content,
    coverImage: p.coverImage,
    tags: p.tags,
    category: p.category,
    leadMagnetId: p.leadMagnetId,
    ctaKey: p.ctaKey,
    inlineOffers: effectiveInlineOffers(p).map(offerToken),
    authorIds: p.authorIds,
  });

  const switchView = async (next: View) => {
    if (next === "editor") {
      setView("editor");
      return;
    }
    const version = next === "live" && post ? liveVersion(post) : editedVersion();
    setPreviewing(next);
    try {
      const content = await hostInlineImages(version.content, hostedImages.current);
      const offersFor = await previewBlog({ title: version.title, slug: post?.slug ?? version.slug, content, category: version.category, tags: version.tags, leadMagnetId: version.leadMagnetId, ctaKey: version.ctaKey, inlineOffers: version.inlineOffers });
      setPreview({ version: { ...version, content }, offers: offersFor });
      setView(next);
    } catch (error) {
      toast.error(`Could not build the preview: ${actionErrorMessage(error)}`);
    } finally {
      setPreviewing(null);
    }
  };

  /** What still stops the post going live, checked the way the backend's missingForPublish does. */
  const missingNow = (): PublishField[] => {
    const body = text.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    const missing: PublishField[] = [];
    if (!title.trim()) missing.push("title");
    if (!description.trim()) missing.push("description");
    if (tags.length === 0) missing.push("tags");
    if (!body && !/<img\b/i.test(text)) missing.push("content");
    if (allAuthors.length === 0) missing.push("authors");
    if (!coverImage.trim()) missing.push("coverImage");
    return missing;
  };

  const publish = async () => {
    const missing = missingNow();
    if (missing.length) {
      setSettingsOpen(["tags", "authors", "coverImage"].includes(missing[0]));
      setErrors(Object.fromEntries(missing.map((f) => [f, FIELD_ERRORS[f]])));
      if (view !== "editor") setView("editor");
      window.setTimeout(() => document.querySelector(`[data-field="${missing[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
      return;
    }
    const knownCtas = new Set(ctas.map((c) => c.key));
    const knownMagnets = new Set(magnets.map((m) => m.slug));
    const badCta = markers.cta.find((k) => k !== "auto" && !knownCtas.has(k));
    const badMagnet = markers.magnet.find((k) => k !== "auto" && !knownMagnets.has(k));
    if (badCta || badMagnet) {
      toast.error(badCta ? `No CTA with the key "${badCta}". Fix or remove that marker.` : `No lead magnet with the slug "${badMagnet}". Fix or remove that marker.`);
      return;
    }
    setOperation("publish");
    try {
      // Whatever is still waiting for the debounce goes first, so what goes live is what's on screen.
      const id = await autosave.flush();
      if (!id) {
        toast.error("Could not save the draft. Try again.");
        return;
      }
      const res = await publishBlog(id);
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setPost(res.data);
      toast.success(published ? "Live post updated" : "Blog published");
    } catch (err: unknown) {
      toast.error(`Could not publish: ${actionErrorMessage(err)}`);
    } finally {
      setOperation(null);
    }
  };

  const unpublish = async () => {
    if (!post || busy || !unpublishDialog.current?.open) return;
    setOperation("unpublish");
    setUnpublishError("");
    try {
      const id = await autosave.flush();
      if (!id) {
        setUnpublishError("Your edits could not be saved. Retry before unpublishing.");
        return;
      }
      const result = await unpublishBlog(id);
      if ("error" in result) {
        setUnpublishError(result.error);
        return;
      }
      setPost(result.data);
      setView("editor");
      setPreview(null);
      window.history.replaceState(null, "", "/heroshima/blogs/" + id + "/edit");
      unpublishDialog.current?.close();
      toast.success("Article moved to drafts");
    } catch (error) {
      setUnpublishError("Could not finish moving the article to drafts. Retry or reload to check its status. " + actionErrorMessage(error));
    } finally {
      setOperation(null);
    }
  };

  const removePost = async () => {
    if (!post || busy || !deleteDialog.current?.open) return;
    setOperation("delete");
    setDeleteError("");
    try {
      // Wait for any pending draft write before deleting that same record.
      await autosave.flush();
      const result = await deleteBlog(post.id);
      if ("error" in result) {
        setDeleteError(result.error);
        setOperation(null);
        return;
      }
      autosave.markSaved(draft);
      toast.success(published ? "Article deleted" : "Draft deleted");
      router.replace("/heroshima/blogs");
      router.refresh();
    } catch (error) {
      setDeleteError(actionErrorMessage(error));
      setOperation(null);
    }
  };

  const discard = async () => {
    if (!post || !window.confirm("Discard your edits and go back to the live version?")) return;
    setOperation("discard");
    try {
      await autosave.flush();
      const res = await discardBlogEdit(post.id);
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      const fresh = draftOf(res.data);
      setPost(res.data);
      setHistory(startHistory(fresh));
      autosave.markSaved(fresh);
      touched.current = false;
      setView("editor");
      toast.success("Edits discarded");
    } catch (err: unknown) {
      toast.error(`Could not discard: ${actionErrorMessage(err)}`);
    } finally {
      setOperation(null);
    }
  };

  // The first touch of any field after a failed publish clears every error at once.
  const clearErrors = (e: SyntheticEvent) => {
    if (Object.keys(errors).length === 0) return;
    if ((e.target as HTMLElement).closest("[data-publish]")) return;
    setErrors({});
  };

  const invalid = (field: PublishField) => Boolean(errors[field]);
  const labelFor = (field: PublishField, text: string) => (
    <label className={cn(ADMIN_LABEL, invalid(field) && "text-[#b23c26]")}>
      {text}
      {invalid(field) && <span className="ml-2 text-xs font-semibold">{errors[field]}</span>}
    </label>
  );

  const previewVersion = preview?.version;
  const previewPost = previewVersion && {
    slug: previewVersion.slug,
    title: previewVersion.title || "Untitled post",
    description: previewVersion.description,
    coverImage: previewVersion.coverImage,
    tags: previewVersion.tags,
    status: view === "live" ? ("PUBLISHED" as const) : status,
    createdAt: post?.createdAt ?? new Date(),
    updatedAt: view === "live" && post ? post.updatedAt : new Date(),
    publishedAt: post?.publishedAt ?? null,
    authors: previewVersion.authorIds.flatMap((id) => byId.get(id) ?? []),
  };

  const primaryLabel = operation === "publish" ? (published ? "Updating…" : "Publishing…") : published ? "Update" : "Publish";
  const primaryDisabled = busy || (published ? !notUpdated : !!post?.hasPendingEdit);
  const deleteLabel = published ? "Delete article" : "Delete draft";
  return (
    <div className="blog-writer" onFocusCapture={clearErrors} onInputCapture={clearErrors}>
      <header className="writing-bar">
        <div className="writing-status">
          <h1>{published ? "Published" : "Draft"}</h1>
          {notUpdated && <span data-not-updated>Unpublished edits</span>}
          <BlogSaveState status={autosave.status} onRetry={() => void autosave.flush()} savedLabel={published ? "Edits saved" : undefined} />
        </div>
        <ViewToggle view={view} loading={previewing} hasLive={published} onChange={switchView} />
        <div className="writing-actions">
          <div className="writing-devices">
            <button type="button" title="Desktop preview" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={16} /></button>
            <button type="button" title="Phone preview" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={16} /></button>
          </div>
          <button type="button" title={deleteLabel} aria-label={deleteLabel} disabled={!post || busy} className="writing-trash"
            onClick={() => { setDeleteError(""); deleteDialog.current?.showModal(); }}>
            <Trash2 size={16} />
          </button>
          {(published || post?.hasPendingEdit) && (
            <button type="button" className="writing-unpublish" disabled={busy || !!previewing}
              onClick={() => { setUnpublishError(""); unpublishDialog.current?.showModal(); }}>
              {published ? "Unpublish" : "Retry move"}
            </button>
          )}
          <button type="button" data-publish onClick={publish} disabled={primaryDisabled} title={published && !notUpdated ? "Up to date" : undefined}>
            {primaryLabel}
          </button>
        </div>
      </header>

      <dialog ref={unpublishDialog} className="writing-confirm" aria-labelledby="unpublish-title" aria-describedby="unpublish-description"
        onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <h2 id="unpublish-title">Move this article to drafts?</h2>
        <p id="unpublish-description">
          <strong>{post?.title}</strong>
          Readers will lose access to the article. Your latest edits will be saved as a draft, and you can publish it again later.
        </p>
        {unpublishError && <p role="alert">{unpublishError}</p>}
        <div>
          <button type="button" disabled={busy} onClick={() => unpublishDialog.current?.close()}>Cancel</button>
          <button type="button" disabled={busy} onClick={unpublish}>{busy ? "Moving to drafts…" : "Unpublish"}</button>
        </div>
      </dialog>

      <dialog ref={deleteDialog} className="writing-confirm" aria-labelledby="delete-title" aria-describedby="delete-description"
        onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <h2 id="delete-title">{published ? "Delete this published article?" : "Delete this draft?"}</h2>
        <p id="delete-description">
          <strong>{(published ? post?.title : title) || "Untitled draft"}</strong>
          {published ? "This permanently removes the live article and all unpublished edits." : "This permanently removes the draft."} This cannot be undone.
        </p>
        {deleteError && <p role="alert">{deleteError}</p>}
        <div>
          <button type="button" disabled={busy} onClick={() => deleteDialog.current?.close()}>Cancel</button>
          <button type="button" disabled={busy} onClick={removePost}><Trash2 size={15} />{busy ? "Deleting…" : deleteLabel}</button>
        </div>
      </dialog>

      {view !== "editor" && preview && previewPost && (
        <div className={cn("mx-auto overflow-clip", phone && "max-w-[390px] border-x border-primary/15")} data-preview={view}>
          <p className="writing-preview-note">
            {view === "live" ? "Live article" : published ? "Preview of your edits. Readers see them once you press Update." : "Draft preview"}
          </p>
          <Article
            data={{ post: previewPost, category: categoryBySlug(previewVersion!.category) ?? null, ...preview.offers, featured: [] }}
            rendered={preview.offers.rendered}
          />
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className={cn("writing-page", view !== "editor" && "hidden", phone && "writing-phone")}>
        <div className="writing-grid">
          <div className="writing-main">
            <div data-field="title">
              {invalid("title") && labelFor("title", "Title")}
              <textarea aria-label="Title" rows={2} value={title} onChange={(e) => set("title", e.target.value)}
                placeholder="Enter blog title" className="writing-title" aria-invalid={invalid("title")} />
            </div>
            <div data-field="description">
              {invalid("description") && labelFor("description", "Description")}
              <textarea aria-label="Description" rows={2} value={description} onChange={(e) => set("description", e.target.value)}
                placeholder="Add a short introduction" className="writing-deck" aria-invalid={invalid("description")} />
            </div>
            <div data-field="content">
              {invalid("content") && labelFor("content", "Content")}
              <div
                ref={editorWrap}
                className={cn("relative", invalid("content") && "[&_.ql-container.ql-snow]:!border-[#b23c26] [&_.block-tools]:!border-[#b23c26]")}
                onMouseDown={(e) => {
                  const quill = quillRef.current?.getEditor();
                  if (quill) exitTrailingBlock(quill, e);
                }}>
                <QuillEditor
                  forwardedRef={quillRef}
                  historyControls={{ canUndo: canUndo(history), canRedo: canRedo(history), onUndo: doUndo, onRedo: doRedo }}
                  value={text}
                  theme="snow"
                  onChange={(value, delta, source) => changeContent(value, delta.ops, source)}
                  modules={quillModules}
                  placeholder="Write the post"
                  className="post-editor"
                />
                <TableBar quillRef={quillRef} wrapRef={editorWrap} />
              </div>
              <details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold">Writing tips</summary>
              <p className={ADMIN_HINT}>
                Choose Insert → Table to add a table at the cursor. Hover a table for its controls. The letter switches the style: F = Full (first row is the heading), R = Rows only, L = Rows only with column labels.
              </p>
              <p className={ADMIN_HINT}>
                To credit a quote, end the quote with a line starting with “---” (e.g. “--- Jane Doe[link here]”). It can be a link. Leave it out for no source. Press Enter on an empty quote line, or click below the quote, to carry on with normal text.
              </p>
              </details>
              {/* Opened by the toolbar's image button. The widget keeps its first callbacks, so they read refs only. */}
              <CldUploadWidget
                options={{ sources: ["local", "url", "unsplash"], folder: "blogs", multiple: false }}
                uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_PRESET}
                onSuccess={(result) => {
                  const info = result?.info;
                  const quill = quillRef.current?.getEditor();
                  if (quill && imageRange.current && info && typeof info !== "string" && info.secure_url) insertImages(quill, imageRange.current, [info.secure_url]);
                }}
                onQueuesEnd={(_r, { widget }) => closeUploadWidget(widget)}>
                {({ open, isLoading }) => (
                  <button type="button" ref={imagePicker} hidden onClick={() => (isLoading ? toast.info("The image picker is still loading. Try again in a moment.") : open())} />
                )}
              </CldUploadWidget>
            </div>
          </div>
          <aside className="writing-rail" data-lenis-prevent>
            <div className="writing-tabs">
              <button type="button" aria-pressed={!settingsOpen} onClick={() => setSettingsOpen(false)}>Outline</button>
              <button type="button" aria-pressed={settingsOpen} onClick={() => setSettingsOpen(true)}>Settings</button>
            </div>
            <div hidden={settingsOpen} className="writing-outline">
              <TableOfContents entries={outline} editor />
              {outline.length === 0 && <p className={ADMIN_HINT}>Add section headings to build your outline.</p>}
            </div>
            <div hidden={!settingsOpen} className="writing-settings">
              <div data-field="coverImage" className="writing-cover">
                {invalid("coverImage") && labelFor("coverImage", "Cover image")}
                {coverImage ? <Image src={coverImage} alt="Article cover" width={1080} height={720} /> : <NoImage className="aspect-video w-full rounded" />}
                <CldUploadWidget
                  options={{ sources: ["local", "url", "unsplash"], folder: "blogs" }}
                  uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_PRESET}
                  onSuccess={(result) => {
                    const info = result?.info;
                    if (info && typeof info !== "string" && info.secure_url) set("coverImage", info.secure_url);
                  }}
                  onQueuesEnd={(_r, { widget }) => closeUploadWidget(widget)}>
                  {({ open }) => (
                    <button type="button" onClick={() => open()} aria-label={coverImage ? "Replace cover image" : "Upload cover image"}>
                      <Camera size={15} />{coverImage ? "Replace" : "Upload cover image"}
                    </button>
                  )}
                </CldUploadWidget>
              </div>
              <div>
                <label htmlFor="blog-category">Category</label>
                <select id="blog-category" value={category} onChange={(e) => set("category", e.target.value)}>
                  <option value="">{suggested ? "Auto · " + suggested.name : "Select category"}</option>
                  {categoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div data-authors data-field="authors">
                <div className="writing-field-heading">
                  {labelFor("authors", "Author")}
                  {publisher && !addingAuthors && !coauthors.length && (
                    <button type="button" onClick={() => setAddingAuthors(true)}>Add co-authors</button>
                  )}
                </div>
                {publisher && (
                  <div data-publisher>
                    {publisher.profileImage ? (
                      <Image src={publisher.profileImage} alt="" width={24} height={24} />
                    ) : <span aria-hidden>{publisher.name.slice(0, 1)}</span>}
                    <span>{publisher.name}</span>
                    <small>{blog ? "Publisher" : "You · publisher"}</small>
                  </div>
                )}
                {(!publisher || addingAuthors || coauthors.length > 0) && (
                  <Select
                    theme={SELECT_THEME}
                    isMulti
                    value={coauthors.map(authorOption)}
                    onChange={(v) => set("coauthorIds", v.map((o) => o.value))}
                    options={coauthorOptions}
                    placeholder={publisher ? "Add co-authors" : "Select authors"}
                    className="mt-2"
                    aria-label="Co-authors"
                    menuPlacement="auto"
                  />
                )}
                {!publisher && <p className={ADMIN_HINT}>The first author you pick becomes the publisher.</p>}
              </div>
              <div data-field="tags" className={cn(invalid("tags") && "[&_.rti--container]:!border-[#b23c26]")}>
                {labelFor("tags", "Tags")}
                <TagsInput value={tags} placeHolder="Add tag…" onChange={(next) => set("tags", next)} name="tags" />
              </div>
              <div>
                <label htmlFor="blog-download">Download</label>
                <Select inputId="blog-download" classNamePrefix="offer" theme={SELECT_THEME} menuPlacement="auto"
                  value={magnetOptions.find((o) => o.value === leadMagnetId) ?? AUTO_OPTION}
                  onChange={(v) => set("leadMagnetId", v?.value ?? "")} options={magnetOptions} />
              </div>
              <div>
                <label htmlFor="blog-cta">End of article</label>
                <Select inputId="blog-cta" classNamePrefix="offer" theme={SELECT_THEME} menuPlacement="auto"
                  value={ctaOptions.find((o) => o.value === ctaKey) ?? AUTO_OPTION}
                  onChange={(v) => set("ctaKey", v?.value ?? "")} options={ctaOptions} />
              </div>
              <details className="writing-extra">
                <summary>Inside the article ({handPlaced ? markers.cta.length + markers.magnet.length : offers.length})</summary>
                <div className="mt-2" data-offers>
                  {!handPlaced && <p className="text-xs text-gray-500">Offers appear before section headings.</p>}
                  {offers.length > 0 && (
                    <ol className="mt-2 space-y-1.5">
                      {offers.map((o, i) => (
                        <li key={`${o.kind}-${o.ref}-${i}`} className="flex items-center gap-2 rounded-md border border-gray-200 px-2.5 py-1.5" data-offer-row>
                          <span className="w-5 text-center text-xs font-bold text-gray-400">{i + 1}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${o.kind === "cta" ? "bg-[#e1f073] text-[#222325]" : "bg-[#222325] text-[#e1f073]"}`}>
                            {o.kind === "cta" ? "CTA" : "Download"}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm text-primary">{offerLabel(o)}</span>
                          <button type="button" onClick={() => moveOffer(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => moveOffer(i, 1)} disabled={i === offers.length - 1} aria-label="Move down" className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => removeOffer(i)} aria-label="Remove" className="rounded p-1 text-gray-500 hover:bg-red-50 hover:text-red-600">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <select
                      aria-label="Add a CTA"
                      className="rounded-md border border-gray-300 bg-white p-1.5 text-xs"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addOffer({ kind: "cta", ref: e.target.value });
                      }}>
                      <option value="">+ Add a CTA…</option>
                      <option value={AUTO}>Auto: the product CTA</option>
                      {ctas.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Add a download form"
                      className="rounded-md border border-gray-300 bg-white p-1.5 text-xs"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addOffer({ kind: "magnet", ref: e.target.value });
                      }}>
                      <option value="">+ Add a download form…</option>
                      <option value={AUTO}>Auto: the sidebar offer</option>
                      {magnets.map((m) => (
                        <option key={m.slug} value={m.slug}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className={ADMIN_HINT}>
                    {handPlaced
                      ? `This post has ${markers.cta.length + markers.magnet.length} marker(s) typed in the text. Those positions win and this list is ignored.`
                      : "Want one at an exact spot? Type [[cta:key]] or [[magnet:slug]] on its own line in the text. Conversions only show in Preview."}
                  </p>
                </div>
              </details>
              <details className="writing-extra">
                <summary>URL and placement</summary>
                <div>
                  <label htmlFor="blog-url">URL</label>
                  <div className="mt-1 flex items-center gap-0 rounded-md border border-gray-300 bg-white px-2">
                    <span className="select-none whitespace-nowrap py-2 text-sm text-gray-400">/blogs/</span>
                    <input
                      id="blog-url" type="text"
                      value={draft.slugTouched ? draft.slug : effectiveSlug}
                      onChange={(e) => {
                        const value = e.target.value;
                        touched.current = true;
                        setHistory((h) => record(h, { ...h.present, slug: value, slugTouched: true }, "slug", UNDO_STEPS));
                      }}
                      placeholder="auto from the title"
                      className="min-w-0 flex-1 py-2 text-sm text-primary outline-none"
                    />
                  </div>
                  <p className={ADMIN_HINT}>
                    Short and descriptive ranks better than long. Keep the words a reader would search for.
                    {slugChanged && <span className="ml-1 font-semibold text-[#b23c26]">Changing this URL permanently redirects the old link to this post.</span>}
                  </p>
                </div>
                <div>
                  <label className={ADMIN_LABEL}>Start here rank</label>
                  <select value={featuredRank} onChange={(e) => set("featuredRank", e.target.value)} aria-label="Start here rank">
                    <option value="">Not hand-picked</option>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}
                        {n === 1 ? " - the lead" : ""}
                      </option>
                    ))}
                  </select>
                  <p className={ADMIN_HINT}>Hand-picked posts show on the blog landing page and in every sidebar.</p>
                </div>
              </details>
              {published && post?.hasPendingEdit && (
                <button type="button" onClick={discard} disabled={busy} className="text-xs font-semibold text-gray-500 underline underline-offset-2 hover:text-[#b23c26] disabled:opacity-50">
                  Discard changes
                </button>
              )}
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
};

export default BlogForm;
