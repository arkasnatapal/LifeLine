import { useEffect, useRef, type ReactNode } from 'react';
import { useLifeline } from '@/store/LifelineContext';
import './lifeline-glass.css';

// accent word on the page -> line drawing
const THEMES: Record<string, string> = {
  'mastery.': 'M50 28C38 18 22 20 14 24v52c10-4 26-4 36 6 10-10 26-10 36-6V24c-8-4-24-6-36 4v54',
  'connected.': 'M20 75L40 45l18 14 24-36M20 75h0M40 45h0M58 59h0M82 23h0',
  'ask.': 'M16 22h68v44H46L28 82V66H16ZM34 44h0M50 44h0M66 44h0',
  'momentum.': 'M10 50h80M22 30v40M32 36v28M68 36v28M78 30v40',
  'milestones.': 'M25 88V14M25 18h50L62 34l13 16H25',
  'energy.': 'M6 52h22l8-20 14 46 12-60 10 34h22',
  'page.': 'M22 12h40l16 16v60H22ZM62 12v16h16M34 46h32M34 60h32M34 74h18',
  'day.': 'M50 32a18 18 0 1 0 .1 0M50 8v10M50 82v10M8 50h10M82 50h10M20 20l8 8M72 72l8 8M80 20l-8 8M28 72l-8 8',
  'water.': 'M50 10C68 36 78 50 78 64a28 28 0 0 1-56 0c0-14 10-28 28-54Z',
  'connections.': 'M35 30a12 12 0 1 0 .1 0M68 36a10 10 0 1 0 .1 0M14 82c2-34 40-34 42 0M58 58c16-6 28 6 28 24',
  'vault.': 'M24 46h52v40H24ZM34 46V32a16 16 0 0 1 32 0v14M50 60v12',
  'timeline.': 'M28 10v80M28 22h0M28 50h0M28 78h0M42 22h38M42 50h28M42 78h34',
};
const HOME: string = 'M8 50h20l8-22 14 46 12-58 10 34h20';

type Props = { eyebrow: string; lead: string; accent: string; description?: string; right?: ReactNode };

export function PageHero({ eyebrow, lead, accent, description, right }: Props) {
  const ref = useRef<HTMLElement>(null);
  const { state } = useLifeline();
  const still = state.preferences.reducedMotion;

  useEffect(() => {
    const page = ref.current?.parentElement;
    if (!page) return;
    page.classList.add('ll');
    page.classList.toggle('ll-still', still);
    return () => page.classList.remove('ll', 'll-still');
  }, [still]);

  return (
    <header ref={ref} className="flex items-center justify-between gap-8 py-4 md:py-8">
      <div className="min-w-0">
        <p className="text-sm text-[var(--text-muted)]">{eyebrow.split(' · ')[0]}</p>
        <h1 className="mt-2 font-hero font-extrabold text-4xl md:text-6xl leading-[1.02] tracking-tighter">
          {lead}{' '}
          <span
            className="font-editorial tracking-normal bg-clip-text text-transparent pr-1"
            style={{
              backgroundImage: 'linear-gradient(95deg, var(--hero-accent-from), var(--hero-accent-via) 52%, var(--hero-accent-to))',
            }}
          >
            {accent}
          </span>
        </h1>
        {description && <p className="mt-3 max-w-xl text-sm md:text-base text-[var(--text-secondary)]">{description}</p>}
        {right && <div className="mt-5 flex flex-wrap items-center gap-3">{right}</div>}
      </div>
      <div aria-hidden="true" className="ll-float hidden md:block relative shrink-0 h-40 w-40 lg:h-48 lg:w-48">
        <span
          className="absolute inset-0 rounded-[42%] rotate-12 border"
          style={{
            background: 'linear-gradient(135deg, rgb(var(--accent-cyan) / 0.22), rgb(var(--accent-sky) / 0.08) 55%, transparent)',
            borderColor: 'rgb(var(--accent-cyan) / 0.28)',
          }}
        />
        <span className="absolute inset-5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl" />
        <svg viewBox="0 0 100 100" className="ll-art absolute inset-11 lg:inset-14 overflow-visible" fill="none" stroke="var(--c1, #22d3ee)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d={THEMES[accent] ?? HOME} pathLength={1} />
        </svg>
      </div>
    </header>
  );
}
