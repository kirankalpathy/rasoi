import { Button } from 'antd';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom';

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  let title = 'Something went wrong';
  let message = 'An unexpected error occurred. Please try again.';
  let detail: string | null = null;

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? 'Page not found' : `Error ${error.status}`;
    message = error.statusText || message;
    detail = typeof error.data === 'string' ? error.data : null;
  } else if (error instanceof Error) {
    message = error.message || message;
    detail = error.stack?.split('\n').slice(0, 3).join('\n') ?? null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-rasoi-paper px-4 py-10 text-rasoi-role-text dark:bg-rasoi-night">
      <div className="rasoi-card w-full max-w-lg p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <AlertTriangle size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/45 dark:text-white/45">Rasoi</p>
            <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-rasoi-role-text">{title}</h1>
            <p className="mt-2 text-sm text-rasoi-ink/65 dark:text-white/65">{message}</p>
            {detail ? (
              <pre className="mt-4 overflow-auto rounded-lg border border-rasoi-ink/10 bg-rasoi-ink/[0.03] p-3 text-xs text-rasoi-ink/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/55">{detail}</pre>
            ) : null}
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
