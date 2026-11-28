import type { ReactNode } from 'react';

function renderInline(text: string, showSyntax: boolean): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Order matters: bold (**), underline (++ or <u>), italic (* or _)
  const re = /(\*\*[^*]+\*\*|\+\+[^+]+\+\+|<u>[\s\S]+?<\/u>|\*[^*\n]+\*|_[^_\n]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const token = m[0];
    const k = key++;
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(showSyntax
        ? <span key={k}><span className="text-rasoi-ink/35 dark:text-white/30">**</span><strong>{token.slice(2, -2)}</strong><span className="text-rasoi-ink/35 dark:text-white/30">**</span></span>
        : <strong key={k}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('++') && token.endsWith('++')) {
      nodes.push(showSyntax
        ? <span key={k}><span className="text-rasoi-ink/35 dark:text-white/30">++</span><u>{token.slice(2, -2)}</u><span className="text-rasoi-ink/35 dark:text-white/30">++</span></span>
        : <u key={k}>{token.slice(2, -2)}</u>);
    } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
      nodes.push(showSyntax
        ? <span key={k}><span className="text-rasoi-ink/35 dark:text-white/30">&lt;u&gt;</span><u>{token.slice(3, -4)}</u><span className="text-rasoi-ink/35 dark:text-white/30">&lt;/u&gt;</span></span>
        : <u key={k}>{token.slice(3, -4)}</u>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(showSyntax
        ? <span key={k}><span className="text-rasoi-ink/35 dark:text-white/30">*</span><em>{token.slice(1, -1)}</em><span className="text-rasoi-ink/35 dark:text-white/30">*</span></span>
        : <em key={k}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('_') && token.endsWith('_')) {
      nodes.push(showSyntax
        ? <span key={k}><span className="text-rasoi-ink/35 dark:text-white/30">_</span><em>{token.slice(1, -1)}</em><span className="text-rasoi-ink/35 dark:text-white/30">_</span></span>
        : <em key={k}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }
    last = m.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export default function MarkdownText({ text, className, showSyntax = true }: { text: string; className?: string; showSyntax?: boolean }) {
  const lines = text.split('\n');
  return (
    <div className={className}>
      {lines.map((line, i) => (
        <p key={i} className="min-h-[1.25em] whitespace-pre-wrap break-words">
          {line ? renderInline(line, showSyntax) : '\u00A0'}
        </p>
      ))}
    </div>
  );
}
