import { useRef } from 'react';
import MarkdownText from './MarkdownText';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  minRows?: number;
}

export default function MarkdownEditor({ value, onChange, ariaLabel, minRows = 2 }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const wrapSelection = (before: string, after: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = value.slice(start, end);
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textareas = Array.from(document.querySelectorAll<HTMLTextAreaElement>('textarea'));
      const idx = textareas.indexOf(e.currentTarget);
      const next = e.shiftKey ? textareas[idx - 1] : textareas[idx + 1];
      if (next) next.focus();
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    const key = e.key.toLowerCase();
    if (key === 'b') { e.preventDefault(); wrapSelection('**', '**'); }
    if (key === 'i') { e.preventDefault(); wrapSelection('*', '*'); }
    if (key === 'u') { e.preventDefault(); wrapSelection('++', '++'); }
  };

  const syncScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const minHeight = `${Math.max(1, minRows) * 1.375 + 0.75}rem`;

  return (
    <div className="relative w-full overflow-hidden rounded-md border border-rasoi-ink/12 bg-white focus-within:border-rasoi-primary dark:border-white/12 dark:bg-rasoi-role-surface dark:focus-within:border-rasoi-accent">
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden px-3 py-1.5 text-sm leading-6 text-rasoi-role-text"
      >
        <MarkdownText text={value || ' '} />
      </div>
      <textarea
        ref={textareaRef}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onScroll={syncScroll}
        className="relative block w-full resize-y bg-transparent px-3 py-1.5 text-sm leading-6 text-transparent caret-rasoi-ink outline-none selection:bg-rasoi-primary/20 dark:caret-white dark:selection:bg-rasoi-accent/25"
        style={{ minHeight }}
        spellCheck={false}
      />
    </div>
  );
}
