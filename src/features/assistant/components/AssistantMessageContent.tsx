import React from 'react';

interface AssistantMessageContentProps {
  /** Message text; `**bold**`, `- item` / `1. item` lists and line breaks are rendered. */
  text: string;
}

const LIST_ITEM = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;

/**
 * Renders inline `**bold**` spans as `<strong>` and leaves everything else as text,
 * so model output is never injected as HTML.
 *
 * @param {string} line One line of message text.
 * @returns {React.ReactNode[]} Text and bold fragments.
 */
function renderInline(line: string): React.ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={index} className="font-semibold text-black">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

/**
 * Displays assistant or user text with the small Markdown subset the assistant uses:
 * paragraphs, bulleted/numbered lists and bold text.
 */
export const AssistantMessageContent: React.FC<
  AssistantMessageContentProps
> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems;
    blocks.push(
      <ul key={`list-${blocks.length}`} className="ml-4 list-disc space-y-1">
        {items.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  text.split('\n').forEach((line) => {
    const item = LIST_ITEM.exec(line);
    if (item) {
      listItems.push(item[1]);
      return;
    }
    flushList();
    if (line.trim()) {
      blocks.push(<p key={`p-${blocks.length}`}>{renderInline(line)}</p>);
    }
  });
  flushList();

  return <div className="space-y-2 break-words">{blocks}</div>;
};
