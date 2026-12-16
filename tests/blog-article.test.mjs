import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { LINE_SPACING, articleBlocks, articleSize, listSpacing, outlineLabel, outlineLevel, readingProgress } from "../app/lib/blog/articleLayout.ts";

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
  it("bounds reading controls and handles articles shorter than the screen", () => {
    assert.deepEqual([9, 15, 35].map(articleSize), [13, 15, 23]);
    assert.equal(readingProgress(200, 1500, 800), 0);
    assert.equal(readingProgress(-200, 1000, 800), .5);
    assert.equal(readingProgress(0, 650, 800), 1);
  });
});
