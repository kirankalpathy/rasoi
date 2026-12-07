import { Button } from 'antd';
import { AlertTriangle, Check, Copy, Home, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';

function parseError(error: unknown): { message: string; file: string; line: string; details: string } {
  let message = 'An unexpected error occurred.';
  let details = '';

  if (isRouteErrorResponse(error)) {
    message = error.statusText || `Route error (${error.status})`;
    const data = typeof error.data === 'string' ? error.data : error.data ? JSON.stringify(error.data, null, 2) : '';
    details = [`Status: ${error.status}`, error.statusText, data].filter(Boolean).join('\n');
  } else if (error instanceof Error) {
    message = error.message || message;
    details = error.stack || error.message || String(error);
  } else if (typeof error === 'string') {
    message = error;
    details = error;
  } else {
    try {
      details = JSON.stringify(error, null, 2);
      message = details?.slice(0, 160) || message;
    } catch {
      details = String(error);
      message = details;
    }
  }

  const stack = details || (error instanceof Error ? error.stack || '' : '');
  // Match common stack formats: (file:line:col), at file:line:col, fn@file:line:col
  const patterns = [
    /\((https?:\/\/[^\s)]+|\/[^\s)]+):(\d+):(\d+)\)/,
    /@((?:https?:\/\/|\/)[^\s)]+):(\d+):(\d+)/,
    /\bat\s+((?:https?:\/\/|\/)[^\s)]+):(\d+):(\d+)/,
    /((?:https?:\/\/|file:\/\/|\/)[^\s):]+):(\d+):(\d+)/,
  ];
  let file = '';
  let line = '';
  for (const re of patterns) {
    const m = stack.match(re);
    if (m) {
      file = m[1] || '';
      line = m[2] || '';
      // Prefer app source file over node_modules/deps when possible
      if (file.includes('/src/')) break;
      if (!file) continue;
    }
  }
  // Clean vite dev url to a readable path
  if (file) {
    try {
      const u = new URL(file);
      file = u.pathname || file;
    } catch {
      // keep as-is
    }
    file = file.replace(/^.*\/src\//, 'src/');
  }

  return { message: message || 'Unknown error', file: file || '—', line: line || '—', details: details || message || '—' };
}

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const info = useMemo(() => parseError(error), [error]);

  const copyText = useMemo(() => {
    return [
      `Error Message:`,
      info.message,
      '',
      `File:`,
      info.file,
      '',
      `Line #:`,
      info.line,
      '',
      `Additional Details:`,
      info.details,
    ].join('\n');
  }, [info]);

  const copyError = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard failures
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-rasoi-paper px-4 py-10 text-rasoi-role-text dark:bg-rasoi-night">
      <div className="rasoi-card w-full max-w-3xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <AlertTriangle size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/45 dark:text-white/45">Rasoi</p>
                <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-rasoi-role-text">Something went wrong</h1>
              </div>
              <Button size="small" icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={() => void copyError()}>
                {copied ? 'Copied' : 'Copy details'}
              </Button>
            </div>

            <div className="mt-5 overflow-hidden rounded-lg border border-rasoi-ink/10 dark:border-white/10">
              <div className="grid grid-cols-[140px_minmax(0,1fr)] border-b border-rasoi-ink/10 dark:border-white/10">
                <div className="bg-rasoi-ink/[0.03] px-3 py-2 text-xs font-medium text-rasoi-ink/60 dark:bg-white/[0.04] dark:text-white/55">Error Message</div>
                <div className="px-3 py-2 text-sm text-rasoi-role-text break-words">{info.message}</div>
              </div>
              <div className="grid grid-cols-[140px_minmax(0,1fr)] border-b border-rasoi-ink/10 dark:border-white/10">
                <div className="bg-rasoi-ink/[0.03] px-3 py-2 text-xs font-medium text-rasoi-ink/60 dark:bg-white/[0.04] dark:text-white/55">File</div>
                <div className="px-3 py-2 text-sm text-rasoi-role-text break-all">{info.file}</div>
              </div>
              <div className="grid grid-cols-[140px_minmax(0,1fr)]">
                <div className="bg-rasoi-ink/[0.03] px-3 py-2 text-xs font-medium text-rasoi-ink/60 dark:bg-white/[0.04] dark:text-white/55">Line #</div>
                <div className="px-3 py-2 text-sm text-rasoi-role-text">{info.line}</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-xs font-medium text-rasoi-ink/60 dark:text-white/55">Additional Details:</div>
              <textarea
                readOnly
                value={info.details}
                className="max-h-72 min-h-40 w-full resize-y rounded-lg border border-rasoi-ink/10 bg-rasoi-ink/[0.03] p-3 text-xs leading-5 text-rasoi-ink/65 outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-white/60"
                spellCheck={false}
              />
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="primary" icon={<Home size={16} />} onClick={() => navigate('/')}>Go Home</Button>
              <Button icon={<RotateCcw size={16} />} onClick={() => window.location.reload()}>Reload</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
