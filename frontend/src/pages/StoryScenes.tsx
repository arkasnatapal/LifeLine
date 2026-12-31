import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const NOISE = ['Exam in 3 days', 'Did you drink water?', 'Gym at 6?', 'Slept 4 hours', 'Assignment due', 'Skipped lunch', 'Call home', '47 unread', 'Streak lost', 'Where did today go?', 'Revise Signals', 'Log your meal'];
const LINES = ['It’s 1 a.m. and everything feels urgent.', 'So you stop, and put it all in one place.', 'Now you can see what matters tonight.'];
const PROMISE = 'You are not a streak, a score or a list of missed tasks. You are one whole person having one whole day.';

function useScrub(build: (root: HTMLElement) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add('(prefers-reduced-motion: no-preference)', () => build(ref.current!));
    return () => mm.revert();
  }, []);
  return ref;
}

/* Panic, implosion, shockwave, orbit, then a portal into calm */
const ORBIT = ['Study', 'Sleep', 'Gym', 'Food', 'Mood', 'Journal', 'Goals', 'People'];

export function NoiseToCalm() {
  const ref = useScrub((root) => {
    const q = gsap.utils.selector(root);
    const clock = q('.clock')[0];
    const time = { m: 60 };
    const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
    const swap = (from: number, at: number) => {
      tl.to(`.line${from}`, { opacity: 0, y: -60, filter: 'blur(12px)', duration: 0.3 }, at)
        .fromTo(`.line${from + 1}`, { opacity: 0, y: 60, filter: 'blur(12px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.3 }, at + 0.3);
    };
    // Act 1: panic
    tl.from('.note', { scale: 4, opacity: 0, stagger: 0.07, duration: 0.3 }, 0)
      .fromTo('.alarm', { opacity: 0 }, { opacity: 1, duration: 1 }, 0)
      .to('.note', { x: 'random(-18, 18)', y: 'random(-18, 18)', duration: 0.07, repeat: 7, yoyo: true }, 1);
    // Act 2: everything implodes
    swap(0, 1.2);
    tl.to('.note', { left: '50%', top: '50%', x: 0, y: 0, scale: 0, rotate: 720, stagger: 0.04, duration: 0.8, ease: 'power4.in' }, 1.7)
      .to('.alarm', { opacity: 0, duration: 0.5 }, 2.4)
      // Act 3: shockwave and warp streaks
      .fromTo('.flash', { opacity: 0 }, { opacity: 0.9, duration: 0.1, yoyo: true, repeat: 1 }, 2.9)
      .fromTo('.wave', { scale: 0, opacity: 1 }, { scale: 9, opacity: 0, stagger: 0.15, duration: 1 }, 2.95)
      .fromTo('.streak', { scaleX: 0, x: 0, opacity: 1 }, { scaleX: 1, x: '60vmax', opacity: 0, stagger: 0.008, duration: 0.8 }, 2.95)
      .fromTo('.core', { scale: 0 }, { scale: 1, duration: 0.7, ease: 'back.out(2)' }, 3);
    // Act 4: your life falls into orbit while the night turns to morning
    swap(1, 3.2);
    tl.fromTo('.orbit', { scale: 0, rotate: -270, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1 }, 3.6)
      .to('.orbit', { rotate: 180, duration: 1.4, ease: 'none' }, 4.6)
      .to('.chip', { rotate: -180, duration: 1.4, ease: 'none' }, 4.6)
      .to(time, { m: 420, duration: 2.4, ease: 'none', onUpdate: () => { clock.textContent = `${Math.floor(time.m / 60)}:${String(Math.floor(time.m % 60)).padStart(2, '0')} am`; } }, 3.6);
    // Act 5: dive through the core
    tl.to('.orbit', { scale: 4, opacity: 0, duration: 0.8, ease: 'power2.in' }, 6)
      .to('.line2', { opacity: 0, duration: 0.3 }, 6)
      .to('.core', { scale: 14, duration: 1, ease: 'power3.in' }, 6.1)
      .fromTo('.breathe', { opacity: 0, scale: 0, letterSpacing: '0.5em' }, { opacity: 1, scale: 2, letterSpacing: '-0.04em', duration: 0.8 }, 6.9)
      .to({}, { duration: 0.5 });
  });
  return (
    <div ref={ref} className="relative h-[700vh] motion-reduce:h-auto">
      <section className="sticky top-0 h-[100svh] overflow-hidden bg-black text-white">
        <div className="alarm absolute inset-0 opacity-0 bg-[radial-gradient(circle,transparent_30%,rgba(255,30,80,0.45))]" />
        <p className="clock absolute top-24 inset-x-0 text-center font-hero font-extrabold text-[clamp(2.4rem,5vw,4.5rem)] tabular-nums text-white/25">1:00 am</p>
        {Array.from({ length: 48 }, (_, i) => (
          <span key={i} className="absolute left-1/2 top-1/2 motion-reduce:hidden" style={{ rotate: `${i * 7.5}deg` }}>
            <span className="streak block h-[2px] w-40 origin-left opacity-0 bg-gradient-to-r from-transparent to-cyan" />
          </span>
        ))}
        {[0, 1, 2].map((i) => <span key={i} className="wave absolute left-1/2 top-1/2 -ml-16 -mt-16 h-32 w-32 rounded-full border-2 border-cyan opacity-0 motion-reduce:hidden" />)}
        <div className="core absolute left-1/2 top-1/2 -ml-16 -mt-16 md:-ml-24 md:-mt-24 h-32 w-32 md:h-48 md:w-48 rounded-full bg-gradient-to-br from-cyan to-violet shadow-[0_0_120px_30px_rgba(0,240,255,0.4)] motion-reduce:hidden" />
        <div className="orbit absolute inset-0 opacity-0 motion-reduce:hidden">
          {ORBIT.map((o, i) => (
            <span key={o} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `calc(50% + ${Math.cos((i * Math.PI) / 4) * 36}vmin)`, top: `calc(50% + ${Math.sin((i * Math.PI) / 4) * 36}vmin)` }}>
              <span className="chip block rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-3 py-2 md:px-5 text-xs md:text-base font-semibold">{o}</span>
            </span>
          ))}
        </div>
        {NOISE.map((n, i) => (
          <span key={n} className="note absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-2xl border border-rose/50 bg-black/60 backdrop-blur-md px-3 py-2 md:px-5 md:py-3 text-xs md:text-base motion-reduce:hidden"
            style={{ left: `${[22, 72, 50, 28, 76, 40][i % 6] + (i > 5 ? 4 : 0)}%`, top: `${22 + i * 5.6}%`, rotate: `${((i * 37) % 17) - 8}deg` }}>
            {n}
          </span>
        ))}
        <div className="absolute inset-x-5 bottom-[6%] grid text-center font-hero font-extrabold text-[clamp(1.35rem,3vw,2.6rem)] leading-tight [text-shadow:0_4px_30px_#000]">
          {LINES.map((l, i) => (
            <p key={l} className={`line${i} [grid-area:1/1] ${i ? 'opacity-0 motion-reduce:hidden' : ''}`}>{l}</p>
          ))}
        </div>
        <p className="breathe absolute inset-0 flex items-center justify-center font-hero font-extrabold text-[clamp(3rem,10vw,7.5rem)] text-white opacity-0 pointer-events-none motion-reduce:hidden">Breathe.</p>
      </section>
    </div>
  );
}

/* A heartbeat draws itself across the screen while the promise lights up */
export function Heartbeat() {
  const ref = useScrub(() => {
    const st = { trigger: ref.current, start: 'top 75%', end: 'bottom 75%', scrub: true };
    // The trace is revealed strictly left to right, led by a glowing cursor
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.monitor', start: 'top 90%', end: 'center 45%', scrub: 0.5 } });
    tl.fromTo('.trace', { clipPath: 'inset(-20% 100% -20% 0%)' }, { clipPath: 'inset(-20% 0% -20% 0%)', ease: 'none' }, 0)
      .fromTo('.cursor', { left: '0%' }, { left: '100%', ease: 'none' }, 0);
    gsap.fromTo('.word', { opacity: 0.1, y: 14 }, { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: st });
  });
  return (
    <div ref={ref} className="relative py-32 md:py-48 text-center overflow-hidden">
      <div className="monitor relative">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="trace block w-full h-32 md:h-56 drop-shadow-[0_0_14px_#00F0FF]" aria-hidden="true">
          <path fill="none" stroke="#00F0FF" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" d="M0 100H90l20-15 20 15h25l15 30 25-100 25 125 18-55h40l25-25 25 25H420l20-15 20 15h25l15 30 25-100 25 125 18-55h40l25-25 25 25H750l20-15 20 15h25l15 30 25-100 25 125 18-55h40l20-20 20 20h20" />
        </svg>
        <span aria-hidden="true" className="cursor absolute inset-y-0 -ml-px w-0.5 bg-gradient-to-b from-transparent via-white to-transparent motion-reduce:hidden" />
      </div>
      <p className="max-w-4xl mx-auto px-5 mt-10 font-hero font-extrabold text-[clamp(1.5rem,3.4vw,2.9rem)] leading-[1.18]">
        {PROMISE.split(' ').map((w, i) => <span key={i} className="word inline-block mr-[0.25em]">{w}</span>)}
      </p>
    </div>
  );
}