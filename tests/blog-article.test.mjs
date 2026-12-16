import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { LINE_SPACING, activeSection, articleBlocks, articleSize, listSpacing, outlineLabel, outlineLevel, readingProgress, selectedRows } from "../app/lib/blog/articleLayout.ts";
import { moveToDraft } from "../app/lib/blog/unpublish.ts";

// Resolve the same local imports as Next while running the real renderer in Node.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/app/lib/seo") return next(new URL("../app/lib/seo.ts", import.meta.url).href, context);
    if (["./editorHtml", "./articleLayout", "./render", "./offers"].includes(specifier) && context.parentURL?.includes("/app/lib/blog/")) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});
const { renderArticle } = await import("../app/lib/blog/article.ts");
hooks.deregister();

const render = (content, title = "Cover letters") => renderArticle(
  { title, content, inlineOffers: [], autoCtas: false },
  { cta: null, leadMagnet: null, ctas: [], magnets: [] },
);

describe("blog article blocks", () => {
  it("removes only a repeated opening title, blank blocks and redundant bullet wrappers", () => {
    const post = render("<p><br></p><h1><strong>Cover letters</strong></h1><p>Intro</p><ul><li>A</li></ul><p></p><ul><li>B</li></ul><h2>Cover letters</h2>");
    assert.deepEqual(post.toc.map((e) => e.text), ["Cover letters"]);
    assert.equal(post.segments[0].html, '<p>Intro</p><ul><li>A</li><li>B</li></ul><h2 id="cover-letters">Cover letters</h2>');
    assert.equal(articleBlocks("<h2>Different</h2><p>Keep<br>this</p>", "Title"), "<h2>Different</h2><p>Keep<br>this</p>");
    assert.equal(articleBlocks("<h1>Q &amp; A</h1><p>Hello</p>", "Q & A"), "<p>Hello</p>");
  });

  it("limits spacing to the selected visual rows, including partial first and last blocks", () => {
    // Five wrapped rows of ten characters in a paragraph starting at offset 20.
    const row = index => Math.floor((index - 20) / 10) * 24;
    assert.deepEqual(selectedRows(20, 70, 32, 38, row), { from: 30, to: 40 });
    assert.deepEqual(selectedRows(20, 70, 30, 50, row), { from: 30, to: 50 });
    assert.deepEqual(selectedRows(20, 70, 49, 100, row), { from: 40, to: 70 });
    assert.deepEqual(selectedRows(20, 70, 0, 41, row), { from: 20, to: 50 });
  });

  it("keeps only supported inline line heights through the public renderer", () => {
    for (const { inline } of LINE_SPACING) {
      const html = '<p><span class="ql-leading-default">Before </span><span class="ql-leading-' + inline + '">chosen</span> after</p>';
      assert.equal(render(html).segments[0].html, html);
    }
    const unsafe = '<p><span class="ql-leading-999" style="line-height:9">bad</span><strong class="ql-leading-200">ok</strong></p>';
    assert.equal(render(unsafe).segments[0].html, '<p>bad<strong class="ql-leading-200">ok</strong></p>');
  });

  it("keeps every spacing option through sanitization of paragraphs, list items and quote lines", () => {
    const css = readFileSync(new URL("../app/components/blog/post.css", import.meta.url), "utf8");
    for (const { value, ratio } of LINE_SPACING.filter((item) => item.value)) {
      const cls = "ql-line-height-" + value;
      const body = render('<p class="' + cls + '">P</p><ul><li class="' + cls + '">L</li></ul><blockquote class="' + cls + '">Q</blockquote><blockquote>--- Writer</blockquote>').segments[0].html;
      assert.equal(body.split('class="' + cls + '"').length, 4);
      assert.match(body, /class="quote-source">Writer/);
      assert.ok(css.includes("." + cls + " { line-height:" + ratio + " "));
    }
  });

  it("allows callouts but refuses arbitrary classes, scripts and inline overrides", () => {
    assert.equal(render('<p class="ql-note-tip other ql-line-height-10" style="color:red">Tip</p><script>alert(0)</script>').segments[0].html, '<p class="ql-note-tip">Tip</p>');
  });

  it("restores list spacing without touching generated nested list wrappers or checkboxes", () => {
    const html = '<ul><li><ul><li data-list="checked">A</li></ul></li><li>B</li></ul>';
    assert.equal(listSpacing(html, ["ql-line-height-1-5", "ql-line-height-invalid"]),
      html.replace('data-list="checked"', 'data-list="checked" class="ql-line-height-1-5"'));
    assert.equal(listSpacing(html, ["ql-line-height-1"]), html);
  });

  it("keeps toolbar formatting on paragraphs and nested lists without copying unsafe classes", () => {
    const list = listSpacing("<ul><li><ul><li>Indented</li></ul></li></ul>", ["ql-align-right ql-indent-1 ql-line-height-2 extra"]);
    const { html } = render('<p class="ql-indent-2 ql-align-center"><s>Old</s> New</p>' + list).segments[0];
    assert.ok(html.includes('<p class="ql-indent-2 ql-align-center"><s>Old</s> New</p>'));
    assert.ok(html.includes('<li class="ql-align-right ql-line-height-2">Indented</li>'));
    assert.doesNotMatch(html, /extra|ql-indent-1/);
  });

  it("renders supported video embeds and strips third-party frames", () => {
    const embed = (src) => '<iframe class="ql-video" src="' + src + '" allowfullscreen="true"></iframe>';
    const { html } = render(embed("https://www.youtube.com/embed/example") +
      embed("https://player.vimeo.com/video/1234") + embed("https://example.org/embed/example")).segments[0];
    assert.equal(html.match(/<iframe/g)?.length, 2);
    assert.doesNotMatch(html, /example\.org/);
  });

  it("keeps explicit offer placement, inline breaks and stable heading anchors", () => {
    const result = render("<p>First<br>second</p><h2>A</h2><p>[[cta:jobs]]</p><h2>A</h2>");
    assert.deepEqual(result.toc.map((e) => e.id), ["a", "a-2"]);
    assert.deepEqual(result.segments[1], { type: "marker", kind: "cta", ref: "jobs" });
    assert.match(result.segments[0].html, /First<br \/>second/);
  });
  it("uses one outline level and avoids repeated numbering", () => {
    assert.equal(outlineLevel([3, 2, 3]), 2);
    assert.equal(outlineLevel([3]), 3);
    assert.equal(outlineLabel("Step 2: Map the job"), "Map the job");
    assert.equal(outlineLabel("1. Heading"), "Heading");
    assert.equal(outlineLabel("2027 hiring"), "2027 hiring");
  });
  it("advances in the reading area without selecting a heading as soon as it enters the viewport", () => {
    assert.equal(activeSection([170, 520, 790], 1500, 800), 0);
    assert.equal(activeSection([-100, 270, 700], 1320, 800), 1);
    assert.equal(activeSection([-100, 330, 700], 1320, 800, 110), 1);
    assert.equal(activeSection([-100, 330, 700], 1320, 800), 0);
  });

  it("reaches the last short section at the end and moves back when scrolling up", () => {
    const tops = [-1600, -900, -300, 230, 537];
    assert.equal(activeSection(tops, 770, 920, 105), 4);
    assert.equal(activeSection(tops.map(top => top + 160), 930, 920, 105), 3);
    assert.equal(activeSection([-344, -115, 181, 526, 800], 1085, 925), 3);
    assert.equal(activeSection([220, 410, 610], 750, 920), 0);
    assert.equal(activeSection([], 200, 920), 0);
  });

  it("bounds reading controls and handles articles shorter than the screen", () => {
    assert.deepEqual([9, 15, 35].map(articleSize), [13, 15, 23]);
    assert.equal(readingProgress(200, 1500, 800), 0);
    assert.equal(readingProgress(-200, 1000, 800), .5);
    assert.equal(readingProgress(0, 650, 800), 1);
  });
});

describe("unpublishing a blog", () => {
  const pendingEdit = { title: "New", content: "<p>Unfinished</p>", tags: [], slug: "new", updatedAt: new Date(123) };

  it("takes the live post offline before storing unfinished edits and clearing the pending copy", async () => {
    const calls = [];
    const result = await moveToDraft("id", async (path, { method = "GET", body } = {}) => {
      calls.push([method, path]);
      if (method === "GET") return { status: "PUBLISHED", slug: "old", pendingEdit };
      if (method === "PUT") {
        assert.deepEqual(body, { status: "DRAFT", slug: "new" });
        return body;
      }
      if (method === "PATCH") {
        assert.equal(body.content, pendingEdit.content);
        assert.deepEqual(body.tags, []);
        return { status: "DRAFT", pendingEdit: structuredClone(pendingEdit) };
      }
      return { status: "DRAFT", title: pendingEdit.title, pendingEdit: null };
    }, () => calls.push(["refresh"]));
    assert.equal(result.title, "New");
    assert.deepEqual(calls, [["GET", "/posts/id/id"], ["PUT", "/posts/id"], ["refresh"], ["PATCH", "/posts/id/autosave"], ["DELETE", "/posts/id/pending"]]);
  });

  it("leaves the pending copy intact on failure or a concurrent change", async () => {
    for (const conflict of [true, false]) {
      const calls = [];
      await assert.rejects(moveToDraft("id", async (_, { method = "GET" } = {}) => {
        calls.push(method);
        if (method === "GET") return { status: "DRAFT", pendingEdit };
        if (!conflict) throw new Error("Write failed");
        return { status: "DRAFT", pendingEdit: { updatedAt: new Date(456) } };
      }, () => {}));
      assert.deepEqual(calls, ["GET", "PATCH"]);
    }
  });
});
