import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-rasoi-role-text">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="rounded bg-rasoi-ink/[0.06] px-1 py-0.5 font-mono text-[0.6875rem] dark:bg-white/[0.08]">{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

export default function ReleaseNotesMarkdown({ body, className = 'max-h-72 overflow-auto text-sm leading-6 text-rasoi-ink/75 dark:text-white/70' }: { body: string; className?: string }) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let key = 0;

  const flushList = () => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={`ul-${key++}`} className="ml-4 list-disc space-y-1">
        {list.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const t = line.trim();
    if (!t) {
      flushList();
      continue;
    }
    if (t.startsWith('### ')) {
      flushList();
      blocks.push(<h4 key={`h4-${key++}`} className="mt-3 text-sm font-semibold text-rasoi-role-text first:mt-0">{renderInline(t.slice(4))}</h4>);
      continue;
    }
    if (t.startsWith('## ')) {
      flushList();
      blocks.push(<h3 key={`h3-${key++}`} className="mt-3 text-base font-semibold text-rasoi-role-text first:mt-0">{renderInline(t.slice(3))}</h3>);
      continue;
    }
    if (t.startsWith('# ')) {
      flushList();
      blocks.push(<h3 key={`h1-${key++}`} className="mt-3 text-base font-semibold text-rasoi-role-text first:mt-0">{renderInline(t.slice(2))}</h3>);
      continue;
    }
    if (t.startsWith('- ') || t.startsWith('* ')) {
      list.push(t.slice(2).trim());
      continue;
    }
    flushList();
    blocks.push(<p key={`p-${key++}`} className="leading-6">{renderInline(t)}</p>);
  }
  flushList();

  return <div className={className}>{blocks}</div>;
}
