"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function StudyMarkdown({ children }) {
  return (
    <div className="study-markdown min-w-0 max-w-full">
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[
        [
          rehypeKatex,
          {
            trust: false,
            strict: "warn",
            maxExpand: 1000,
            maxSize: 20,
          },
        ],
      ]}
      skipHtml
      components={{
        img: () => null,
        table: ({ children }) => (
          <div className="my-4 max-w-full overflow-x-auto">
            <table>{children}</table>
          </div>
        ),
      }}
    >
      {children || ""}
    </ReactMarkdown>
    </div>
  );
}
