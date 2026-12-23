import { definitionGroup } from "./DefinedText";
import type { Inline } from "@/content/types";

export function Explanation({ paragraphs }: { paragraphs: Inline[][] }) {
  const define = definitionGroup();
  return (
    <div className="explanation">
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex}>
          {paragraph.map((part, partIndex) =>
            typeof part === "string" ? (
              <span key={partIndex}>{define(part)}</span>
            ) : (
              <a key={partIndex} href={part.href} target={part.href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
                {part.text}
              </a>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
