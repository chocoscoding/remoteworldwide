"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps, type RefObject } from "react";
import { createPortal } from "react-dom";
import BlockTools from "./BlockTools";
import { listSpacing } from "@/app/lib/blog/articleLayout";
import type ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { registerTableStyle } from "./tableStyle";
import { registerSoftBreak } from "./softBreak";
import { registerLineHeight } from "./lineHeight";

type QuillProps = ComponentProps<typeof ReactQuill>;

const QuillWithRef = dynamic(
  async () => {
    const { default: RQ, Quill } = await import("react-quill-new");
    registerTableStyle(Quill);
    registerSoftBreak(Quill);
    registerLineHeight(Quill);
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
    function Wrapped({ forwardedRef, ...props }: QuillProps & { forwardedRef: RefObject<ReactQuill | null> }) {
      const [instance, setInstance] = useState<InstanceType<typeof Quill> | null>(null);
      useEffect(() => {
        const editor = forwardedRef.current?.getEditor();
        if (editor) setInstance(editor);
      }, [forwardedRef]);
      const toolbar = instance?.getModule("toolbar") as { container: HTMLElement } | undefined;
      return <>
        <BlogQuill ref={forwardedRef} {...props} />
        {instance && toolbar && createPortal(<BlockTools editor={instance} />, toolbar.container)}
      </>;
    }
    return Wrapped;
  },
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-md bg-gray-100" /> },
);

export type QuillRef = RefObject<ReactQuill | null>;

const QuillEditor = (props: QuillProps & { forwardedRef: QuillRef }) => <QuillWithRef {...props} />;

export default QuillEditor;
