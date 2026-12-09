"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function StudyMarkdown({ children }) {
  return (
    <div className="study-markdown min-w-0 max-w-full">
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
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
      }}
    >
      {children || ""}
    </ReactMarkdown>
    </div>
  );
}
