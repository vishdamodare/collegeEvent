import { Fragment } from "react";
import { cn } from "@/utils/cn";

/** Turns http(s) URLs inside organizer-written text into safe clickable links. */
function linkify(text: string) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-lime underline underline-offset-2 [overflow-wrap:anywhere] hover:opacity-80"
      >
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type Block =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

const BULLET_LINE = /^\s*(?:•|-|\*)\s+(.+)$/;

/** Groups raw multiline text into paragraphs and bullet lists so wrapped bullets keep clean alignment. */
function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);

  for (const chunk of paragraphs) {
    const lines = chunk.split("\n").map((l) => l.trimEnd());
    let pendingParagraph: string[] = [];
    let pendingList: string[] = [];

    const flushParagraph = () => {
      const joined = pendingParagraph.join("\n").trim();
      if (joined) blocks.push({ type: "paragraph", text: joined });
      pendingParagraph = [];
    };

    const flushList = () => {
      if (pendingList.length) blocks.push({ type: "list", items: pendingList });
      pendingList = [];
    };

    for (const line of lines) {
      const bullet = line.match(BULLET_LINE);
      if (bullet) {
        flushParagraph();
        pendingList.push(bullet[1].trim());
      } else if (line.trim()) {
        flushList();
        pendingParagraph.push(line.trimStart());
      }
    }

    flushParagraph();
    flushList();
  }

  return blocks;
}

interface EventDescriptionProps {
  text: string;
  className?: string;
}

/** Renders organizer-written event descriptions with clean paragraph spacing, aligned bullets, and safe links. */
export function EventDescription({ text, className }: EventDescriptionProps) {
  const blocks = parseBlocks(text);

  return (
    <div className={cn("space-y-3.5 text-text-muted leading-relaxed text-[15px] break-words", className)}>
      {blocks.map((block, idx) =>
        block.type === "list" ? (
          <ul key={idx} className="space-y-2 pl-0.5">
            {block.items.map((item, itemIdx) => (
              <li key={itemIdx} className="flex items-start gap-2.5 text-pretty">
                <span
                  aria-hidden="true"
                  className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-text-faint"
                />
                <span className="min-w-0 flex-1">{linkify(item)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={idx} className="whitespace-pre-line text-pretty">
            {linkify(block.text)}
          </p>
        ),
      )}
    </div>
  );
}
