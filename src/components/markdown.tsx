"use client";

import { memo } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { NoteImage } from "@/components/note-image";
import { Checkbox } from "@/components/ui/checkbox";
import { rehypeHtmlText, rehypeTasks } from "@/lib/rehype-note";

const staticComponents: Components = {
  a: ({ node: _, href, children, ...props }) =>
    // Footnotes link within the note
    href?.startsWith("#") ? (
      <a href={href} {...props}>
        {children}
      </a>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    ),
  img: ({ src, alt = "" }) => {
    const address = typeof src === "string" ? src : undefined;
    return <NoteImage key={address} src={address} alt={alt} />;
  },
};

const remarkPlugins = [remarkGfm, remarkMath];
const rehypePlugins: Options["rehypePlugins"] = [
  rehypeTasks,
  rehypeHtmlText,
  // Limits keep a formula from freezing the page or covering what is around the note
  [
    rehypeKatex,
    { trust: false, strict: "ignore", maxSize: 20, maxExpand: 500 },
  ],
];

/** Markdown with GitHub's additions and formulas. HTML in it is shown as text, never run. */
export const Markdown = memo(function Markdown({
  text,
  onToggleTask,
}: {
  text: string;
  /** Gets where the item of a clicked checkbox starts in the text. */
  onToggleTask: (offset: number) => void;
}) {
  const components: Components = {
    ...staticComponents,
    input: ({ node, checked }) => {
      const { dataOffset, dataLabel } = node?.properties ?? {};
      return (
        <Checkbox
          checked={Boolean(checked)}
          disabled={typeof dataOffset !== "number"}
          aria-label={String(dataLabel || "Done")}
          onCheckedChange={() => onToggleTask(Number(dataOffset))}
        />
      );
    },
  };
  return (
    <div className="note">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});
