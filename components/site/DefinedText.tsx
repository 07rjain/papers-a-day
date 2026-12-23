import { Fragment, useId } from "react";
import { definitionsIn } from "@/content/definitions";

// Group related paragraphs so returning terms only interrupt the first mention.
export function definitionGroup() {
  const seen = new Set<string>();
  return (text: string) => <DefinedText text={text} matches={definitionsIn(text, seen)} />;
}

export function DefinedText({ text, matches = definitionsIn(text) }: {
  text: string;
  matches?: ReturnType<typeof definitionsIn>;
}) {
  const prefix = useId();
  if (!matches.length) return text;

  let start = 0;
  const parts = matches.map(({ index, word, entry }) => {
    const id = `${prefix}-${entry.id}`;
    const before = text.slice(start, index);
    start = index + word.length;
    return (
      <Fragment key={index}>
        {before}
        <button type="button" className="term-trigger" popoverTarget={id}
          aria-label={`Define ${word}`}>{word}</button>
        <span className="term-definition" id={id} popover="auto" role="note">
          <strong>{entry.term}</strong>
          {entry.definition}
          <button type="button" aria-label="Close definition" popoverTarget={id} popoverTargetAction="hide">×</button>
        </span>
      </Fragment>
    );
  });
  return <>{parts}{text.slice(start)}</>;
}
