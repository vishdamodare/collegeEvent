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

/** Bolds a leading `Label: Value` prefix (e.g. `Team Size: 2 Members`) without breaking URLs (`https://...`). */
function renderWithBoldLabel(text: string) {
  const match = text.match(/^([^:\n]{2,48}):\s+(.+)$/);
  if (match && !/^https?$/i.test(match[1].trim())) {
    return (
      <>
        <strong className="font-semibold text-text-main">{match[1].trim()}:</strong>{" "}
        {linkify(match[2])}
      </>
    );
  }
  return linkify(text);
}

/** Detects standalone short section headings (e.g. `The Challenge:`, `IMPORTANT DATES`, `Competition Structure`). */
function isSectionHeading(line: string) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 64 || /^https?:\/\//i.test(trimmed)) return false;
  if (trimmed.endsWith(":") && !/[.!?]$/.test(trimmed.slice(0, -1))) return true;
  // Short ALL-CAPS label without sentence punctuation (e.g. "EVENT DETAILS", "PRIZE POOL: ₹60,000")
  if (
    trimmed.length >= 4 &&
    trimmed === trimmed.toUpperCase() &&
    /[A-Z]/.test(trimmed) &&
    !/[.!?]$/.test(trimmed)
  ) {
    return true;
  }
  return false;
}

type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

const BULLET_LINE = /^\s*(?:•|-|\*)\s+(.+)$/;

/** Groups raw multiline text into headings, paragraphs, and bullet lists so descriptions read cleanly. */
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
      const trimmed = line.trim();
      const bullet = line.match(BULLET_LINE);
      if (bullet) {
        flushParagraph();
        pendingList.push(bullet[1].trim());
      } else if (trimmed && isSectionHeading(trimmed) && pendingParagraph.length === 0) {
        flushList();
        blocks.push({ type: "heading", text: trimmed });
      } else if (trimmed) {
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

/** Renders organizer-written event descriptions with clean section hierarchy, aligned bullets, and safe links. */
export function EventDescription({ text, className }: EventDescriptionProps) {
  const blocks = parseBlocks(text);

  return (
    <div className={cn("space-y-3.5 text-text-muted leading-relaxed text-[15px] break-words", className)}>
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h3
              key={idx}
              className="pt-2 first:pt-0 text-[13px] font-bold uppercase tracking-wider text-text-main"
            >
              {block.text.replace(/:$/, "")}
            </h3>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={idx} className="space-y-2 pl-0.5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5 text-pretty">
                  <span
                    aria-hidden="true"
                    className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-lime"
                  />
                  <span className="min-w-0 flex-1">{renderWithBoldLabel(item)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-line text-pretty">
            {renderWithBoldLabel(block.text)}
          </p>
        );
      })}
    </div>
  );
}
