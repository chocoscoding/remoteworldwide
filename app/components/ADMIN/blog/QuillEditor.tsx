"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps, type RefObject } from "react";
import BlockTools, { type HistoryControls } from "./BlockTools";
import { listSpacing } from "@/app/lib/blog/articleLayout";
import type ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { registerTableStyle } from "./tableStyle";
import { registerSoftBreak } from "./softBreak";
import { registerLineHeight } from "./lineHeight";

type QuillProps = ComponentProps<typeof ReactQuill> & { historyControls: HistoryControls };

const QuillWithRef = dynamic(
  async () => {
    const { default: RQ, Quill } = await import("react-quill-new");
    registerTableStyle(Quill);
    registerSoftBreak(Quill);
    registerLineHeight(Quill);
    // Snow normally serializes a video as a text link. Preserve the iframe
    // so the article renderer can apply its existing embed host allowlist.
    const Video = Quill.import("formats/video") as new (...args: never[]) => { domNode: HTMLIFrameElement };
    class BlogVideo extends Video {
      html() { return this.domNode.outerHTML; }
    }
    Quill.register("formats/video", BlogVideo, true);

    class BlogQuill extends RQ {
      override createEditor(...args: Parameters<ReactQuill["createEditor"]>) {
        const editor = super.createEditor(...args);
        // Quill's semantic list serializer rebuilds <li> tags without their block classes.
        const semantic = editor.getSemanticHTML.bind(editor);
        editor.getSemanticHTML = (...range) => {
          const html = typeof range[0] === "object" ? semantic(range[0]) : semantic(range[0], typeof range[1] === "number" ? range[1] : undefined);
          if (range.length || !html.includes("<li")) return html;
          return listSpacing(html, Array.from(editor.root.querySelectorAll("li"), (item) => item.className));
        };
        return editor;
      }
    }
    function Wrapped({ forwardedRef, historyControls, ...props }: QuillProps & { forwardedRef: RefObject<ReactQuill | null> }) {
      const [instance, setInstance] = useState<InstanceType<typeof Quill> | null>(null);
      useEffect(() => {
        const editor = forwardedRef.current?.getEditor();
        if (editor) setInstance(editor);
      }, [forwardedRef]);
      return <>
        {instance && <BlockTools editor={instance} {...historyControls} />}
        <BlogQuill bounds=".post-editor" ref={forwardedRef} {...props} />
      </>;
    }
    return Wrapped;
  },
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-md bg-gray-100" /> },
);

export type QuillRef = RefObject<ReactQuill | null>;

const QuillEditor = (props: QuillProps & { forwardedRef: QuillRef }) => <QuillWithRef {...props} />;

export default QuillEditor;
