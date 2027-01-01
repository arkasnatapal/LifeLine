import { useEffect, useRef } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
}

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

/**
 * Official Cloudflare Turnstile widget.
 * When `VITE_TURNSTILE_SITE_KEY` is not configured in `.env`, renders an honest
 * unconfigured notice so local development works without pretending to run or
 * bypass a live Cloudflare bot gate.
 */
export function TurnstileWidget({ onVerify, onExpire }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;

    const renderWidget = () => {
      if (!containerRef.current || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: 'dark',
        callback: (token: string) => onVerify(token),
        'expired-callback': () => onExpire?.(),
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const existing = document.querySelector('script[data-cf-turnstile]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.setAttribute('data-cf-turnstile', 'true');
      script.onload = renderWidget;
      document.head.appendChild(script);
    } else {
      existing.addEventListener('load', renderWidget);
    }
  }, [onVerify, onExpire]);

  if (!SITE_KEY) {
    return (
      <div className="p-3.5 rounded-2xl bg-amber/10 border border-amber/25 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
        <ShieldAlert className="w-4 h-4 text-amber shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Cloudflare Turnstile not configured</div>
          <p className="mt-0.5 text-[11px] leading-relaxed">
            Set <code className="font-mono text-cyan">VITE_TURNSTILE_SITE_KEY</code> and{' '}
            <code className="font-mono text-cyan">TURNSTILE_SECRET_KEY</code> in <code className="font-mono">.env</code> to enable live bot verification.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
        <ShieldCheck className="w-3.5 h-3.5 text-cyan" />
        <span>Protected by Cloudflare Turnstile</span>
      </div>
      <div ref={containerRef} className="min-h-[65px] flex items-center" />
    </div>
  );
}
