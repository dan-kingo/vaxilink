"use client";

import { useEffect, useRef } from "react";
import {
  Bold,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Underline,
} from "lucide-react";

import { cn } from "@/lib/utils";

type RichTextEditorProps = {
  /** Initial HTML, applied once on mount (uncontrolled thereafter). */
  initialHtml: string;
  onChange: (html: string) => void;
  onStats?: (stats: { words: number; chars: number }) => void;
};

type ToolButton =
  | { kind: "cmd"; icon: typeof Bold; label: string; command: string; value?: string }
  | { kind: "link"; icon: typeof Link2; label: string };

const TOOLS: ToolButton[] = [
  { kind: "cmd", icon: Heading1, label: "Heading 1", command: "formatBlock", value: "h2" },
  { kind: "cmd", icon: Heading2, label: "Heading 2", command: "formatBlock", value: "h3" },
  { kind: "cmd", icon: Bold, label: "Bold", command: "bold" },
  { kind: "cmd", icon: Italic, label: "Italic", command: "italic" },
  { kind: "cmd", icon: Underline, label: "Underline", command: "underline" },
  { kind: "cmd", icon: List, label: "Bullet list", command: "insertUnorderedList" },
  { kind: "cmd", icon: ListOrdered, label: "Numbered list", command: "insertOrderedList" },
  { kind: "cmd", icon: Quote, label: "Quote", command: "formatBlock", value: "blockquote" },
  { kind: "link", icon: Link2, label: "Insert link" },
];

/**
 * Lightweight WYSIWYG editor backed by a contentEditable region. Uncontrolled:
 * the initial HTML is set once so the caret never jumps, and edits are pushed up
 * via onChange. Uses execCommand — deprecated but universally supported and
 * dependency-free, which keeps the content authoring self-contained.
 */
export function RichTextEditor({ initialHtml, onChange, onStats }: RichTextEditorProps) {
  const ref = useRef<HTMLDivElement>(null);

  const emitStats = (el: HTMLDivElement) => {
    const text = el.innerText.trim();
    const words = text ? text.split(/\s+/).length : 0;
    onStats?.({ words, chars: text.length });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = initialHtml || "<p></p>";
    emitStats(el);
    // Run once on mount — the editor is intentionally uncontrolled afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInput = () => {
    const el = ref.current;
    if (!el) return;
    onChange(el.innerHTML);
    emitStats(el);
  };

  const exec = (command: string, value?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, value);
    handleInput();
  };

  const insertLink = () => {
    const url = window.prompt("Enter URL");
    if (url) exec("createLink", url);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 p-1.5">
        {TOOLS.map((tool, i) => {
          const Icon = tool.icon;
          return (
            <button
              key={i}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                tool.kind === "link" ? insertLink() : exec(tool.command, tool.value)
              }
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        className={cn(
          "prose-editor min-h-64 max-w-none px-4 py-3 text-sm text-foreground focus:outline-none",
          "[&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-xl [&_h2]:font-bold",
          "[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold",
          "[&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5",
          "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
          "[&_a]:text-primary [&_a]:underline",
        )}
      />
    </div>
  );
}
