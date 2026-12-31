import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { PlainImage } from "@/components/plain-image";

const components: Components = {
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
  img: ({ node: _, src, alt = "", ...props }) =>
    typeof src === "string" && src ? (
      <PlainImage src={src} alt={alt} loading="lazy" {...props} />
    ) : (
      <span className="text-muted-foreground">{alt || "Image"}</span>
    ),
};

const remarkPlugins = [remarkGfm, remarkMath];
const rehypePlugins = [
  [rehypeKatex, { trust: false, strict: "ignore" }] as [
    typeof rehypeKatex,
    { trust: boolean; strict: "ignore" },
  ],
];

/** Markdown with GitHub's additions and formulas. HTML in it is shown as text, never run. */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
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
