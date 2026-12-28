"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Shows markdown safely. react-markdown builds React elements instead of using
 * innerHTML, drops raw HTML, and removes links such as "javascript:...".
 * Do not add rehype-raw here: that would let HTML from a note through.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, title, children: text }) => (
            <a href={href} title={title} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
