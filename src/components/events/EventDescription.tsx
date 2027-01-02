import { Fragment } from "react";
import { cn } from "@/utils/cn";

/** Remove decorative emojis/pictographs from organizer-pasted text for clean editorial typography. */
export function stripDecorativeEmojis(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^\s+/gm, (m) => m);
}

/** Hide third-party portal registration promos (e.g. "Register on the official portal: https://unstop.com/...") so registrations stay on CollegeEvent. */
function stripExternalPortalPromos(text: string): string {
  return text
    .replace(
      /(?:^|\n)\s*(?:register\s+(?:now\s+)?(?:on|via|through)\s+(?:the\s+)?(?:official\s+)?(?:unstop\s+)?portal\s*:?\s*\n?\s*https?:\/\/(?:www\.)?unstop\.com[^\s]*)/gi,
      ""
    )
    .replace(/(?:^|\n)\s*(?:registration\s+link\s*:?\s*)?https?:\/\/(?:www\.)?unstop\.com[^\s]*/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Turns http(s) URLs inside organizer-written text into safe clickable links. */
function linkify(text: string) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
    i % 2 ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--color-lime)] underline underline-offset-2 [overflow-wrap:anywhere] hover:opacity-80"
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
  variant?: "compact" | "editorial";
}

function renderList(items: string[], keyPrefix: string) {
  return (
    <ul key={keyPrefix} className="space-y-2">
      {items.map((item, itemIdx) => (
        <li key={itemIdx} className="flex items-start gap-2.5 text-pretty">
          <span
            aria-hidden="true"
            className="mt-[0.64em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-lime)]"
          />
          <span className="min-w-0 flex-1">{renderWithBoldLabel(item)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Renders organizer-written event descriptions with clean section hierarchy, aligned bullets, and safe links. */
export function EventDescription({ text, className, variant = "compact" }: EventDescriptionProps) {
  const blocks = parseBlocks(stripDecorativeEmojis(stripExternalPortalPromos(text)));

  if (variant === "editorial") {
    // Group leading content separately from each titled sub-section so long descriptions look structured across all devices
    const leadBlocks: Block[] = [];
    const sections: Array<{ title: string; blocks: Block[] }> = [];
    let currentSection: { title: string; blocks: Block[] } | null = null;

    for (const block of blocks) {
      if (block.type === "heading") {
        currentSection = { title: block.text.replace(/:$/, ""), blocks: [] };
        sections.push(currentSection);
      } else if (currentSection) {
        currentSection.blocks.push(block);
      } else {
        leadBlocks.push(block);
      }
    }

    return (
      <div className={cn("space-y-4 text-text-muted leading-[1.7] text-[14.5px] sm:text-[15px] break-words", className)}>
        {leadBlocks.map((block, idx) =>
          block.type === "list" ? (
            renderList(block.items, `lead-${idx}`)
          ) : (
            <p key={`lead-${idx}`} className="whitespace-pre-line text-pretty text-text-main/90">
              {renderWithBoldLabel(block.text)}
            </p>
          ),
        )}

        {sections.length > 0 && (
          <div className="space-y-3 pt-1">
            {sections.map((sec, sIdx) => (
              <div
                key={sIdx}
                className="rounded-xl border border-border/75 bg-[var(--color-bg-elevated)]/60 p-4 sm:p-5 space-y-2.5"
              >
                <h3 className="text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.08em] text-text-main flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-lime)] shrink-0" aria-hidden />
                  <span>{sec.title}</span>
                </h3>
                {sec.blocks.map((block, bIdx) =>
                  block.type === "list" ? (
                    renderList(block.items, `sec-${sIdx}-${bIdx}`)
                  ) : (
                    <p key={`sec-${sIdx}-${bIdx}`} className="whitespace-pre-line text-pretty text-[13.5px] sm:text-[14.5px]">
                      {renderWithBoldLabel(block.text)}
                    </p>
                  ),
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3 text-text-muted leading-[1.65] text-[14px] break-words", className)}>
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h3
              key={idx}
              className="pt-2 first:pt-0 pb-1 border-b border-border/50 text-[12px] font-bold uppercase tracking-[0.08em] text-text-main"
            >
              {block.text.replace(/:$/, "")}
            </h3>
          );
        }
        if (block.type === "list") {
          return renderList(block.items, `compact-${idx}`);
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
