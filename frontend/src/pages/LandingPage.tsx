import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BarChart3, BookOpen, Bot, CalendarDays, Dumbbell, GraduationCap, HeartPulse, Moon, Salad, Target, Users, Wallet, Repeat, Mic, Brain, Newspaper, Waypoints, Scale, Bell } from 'lucide-react';
import evening from '@/img/story-evening.jpg';
import { useLifeline } from '@/store/LifelineContext';
import { Heartbeat, NoiseToCalm } from './StoryScenes';
import { Cinema, SceneBreak } from './Cinema';

gsap.registerPlugin(ScrollTrigger);

const SPACES = [
  [CalendarDays, 'My Day', 'Your whole day on one timeline.'],
  [GraduationCap, 'Academics', 'Subjects, revision and exam countdowns.'],
  [Dumbbell, 'Fitness', 'Sets, reps and personal records.'],
  [Salad, 'Food & Water', 'Simple tracking, honest estimates.'],
  [HeartPulse, 'Wellness', 'Sleep, mood and energy.'],
  [BookOpen, 'Journal', 'Private unless you say otherwise.'],
  [Bot, 'Companion', 'Remembers only what you approve.'],
  [Users, 'People', 'The moments that matter.'],
  [Target, 'Goals', 'Big plans in small steps.'],
  [Wallet, 'Money', 'Spending, budgets and saving goals.'],
  [Repeat, 'Routines', 'Daily habits that hold the rest together.'],
  [BarChart3, 'Insights', 'See your patterns. No made-up data.'],
] as const;
const STEPS = [
  ['Capture', 'Start a timer, tick a task or add a quick note. It takes a few seconds, and skipping is fine.', 'M20 60h20l8-30 16 55 10-35 6 10h20'],
  ['Connect', 'Sleep, study, food and training sit on one timeline, so you can see what affects what.', 'M25 70L50 25l25 45H25M50 25v-10M25 70l-10 10M75 70l10 10'],
  ['Understand', 'Simple charts and a companion point out patterns. Days you skipped stay blank.', 'M20 80V55M40 80V35M60 80V48M80 80V18'],
  ['Adjust', 'Plan tomorrow around how you really are: lighter after a bad night, bolder after a good one.', 'M20 52l20 20 40-45'],
];
const FAQ = [
  ['What is LIFELINE?', 'An AI-powered personal life operating system that brings your studies, health, routines, money, relationships and ambitions together.'],
  ['Who is it for?', 'Students and anyone balancing work or study with health and rest.'],
  ['Do I have to track everything?', 'No. Start with one area and add more when you want.'],
  ['Is it medical advice?', 'No. It helps you notice patterns. Speak to a professional about health concerns.'],
];
const NODES = ['Sleep', 'Study', 'Fitness', 'Food', 'Mood', 'Money', 'People', 'Goals'];
// [from, to, example insight]
const LINKS: [number, number, string][] = [
  [0, 1, 'After short nights, your study sessions tend to end early.'],
  [2, 4, 'On days you move, your mood is often steadier.'],
  [3, 2, 'Workouts feel harder when lunch gets skipped.'],
  [5, 4, 'Spending climbs in the same weeks your stress does.'],
  [6, 4, 'A call home often lifts a heavy evening.'],
  [1, 7, 'Your plan says exams first. This week says otherwise.'],
];
const at = (i: number) => [200 + 150 * Math.sin((i * Math.PI) / 4), 200 - 150 * Math.cos((i * Math.PI) / 4)];
const POWERS = [
  [Waypoints, 'Finds patterns', 'Looks across every area and shows what tends to move together.'],
  [Scale, 'Helps you decide', 'Weighs your deadlines, energy and goals before suggesting what comes first.'],
  [Brain, 'Remembers, with permission', 'Keeps your preferences and history so you never start from zero.'],
  [Newspaper, 'Sums it up', 'A short daily recap and a weekly review of progress and slip-ups.'],
  [Bell, 'Speaks up early', 'Timely reminders that fit what is actually happening in your day.'],
  [Mic, 'Listens your way', 'Tap, type or talk. Voice is there only if you want it.'],
] as const;
const CHAT = [
  [true, 'I slept badly and I have an exam on Friday. What should I do today?'],
  [false, 'Start with one 40-minute revision block while you are fresh. Swap the heavy workout for a walk.'],
  [true, 'Did I keep up with my goals this week?'],
  [false, 'Study was on track. You planned four workouts and did two. Want to move one to Saturday?'],
] as const;

export function LandingPage() {
  const { setAppView } = useLifeline();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = reduce ? null : new Lenis({ duration: 1.15 });
    const raf = (t: number) => lenis?.raf(t * 1000);
    lenis?.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);

    const mm = gsap.matchMedia(root);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const pinned = (trigger: string) => ({ trigger, start: 'top top', end: 'bottom bottom', scrub: 0.8 });

      // Hero: cinematic masked line reveal (calm, crisp, Apple/Linear feel)
      gsap.from('.hero-reveal', {
        yPercent: 110,
        opacity: 0,
        filter: 'blur(10px)',
        stagger: 0.14,
        delay: 0.35,
        duration: 1.05,
        ease: 'power4.out',
        clearProps: 'filter',
      });
      gsap.from('.hero-accent-line', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        delay: 0.95,
        ease: 'power3.out',
      });
      gsap.from('.phone-wrap', { y: 120, opacity: 0, duration: 1.4, delay: 1.2, ease: 'power3.out' });
      gsap.fromTo('.ring-fill', { strokeDashoffset: 1 }, { strokeDashoffset: 0.22, duration: 2, delay: 1.8 });
      gsap.from('.row', { x: 40, opacity: 0, stagger: 0.2, delay: 2 });
      gsap.from('.col', { scaleY: 0, transformOrigin: 'bottom', stagger: 0.08, delay: 2.2 });
      gsap.to('.toast', { y: -12, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.6 });
      const tilt = (e: PointerEvent) => { if (e.pointerType === 'mouse') gsap.to('.phone', { rotateY: (e.clientX / innerWidth - 0.5) * 24, rotateX: (0.5 - e.clientY / innerHeight) * 14, transformPerspective: 1000, duration: 0.8 }); };
      root.current!.addEventListener('pointermove', tilt);
      gsap.utils.toArray<HTMLElement>('.rise').forEach((el) => gsap.from(el, { y: 80, opacity: 0, scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 65%', scrub: true } }));
      gsap.utils.toArray<SVGPathElement>('.stroke').forEach((el) => gsap.fromTo(el, { strokeDashoffset: 1 }, { strokeDashoffset: 0, scrollTrigger: { trigger: el.closest('li'), start: 'top 85%', end: 'top 45%', scrub: true } }));
      gsap.to('.hero-body', { scale: 0.7, opacity: 0, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true } });

      // Wheel of spaces
      gsap.timeline({ scrollTrigger: { ...pinned('.wheel-wrap'), onUpdate: (s) => setActive(Math.round(s.progress * 11)) } })
        .to('.wheel', { rotate: -330, ease: 'none' }, 0)
        .to('.face-up', { rotate: 330, ease: 'none' }, 0);

      // Life map: one connection lights up at a time
      const map = gsap.timeline({ scrollTrigger: pinned('.map-wrap') });
      map.from('.node', { scale: 0, transformOrigin: '50% 50%', stagger: 0.08, duration: 0.4 });
      LINKS.forEach((_, i) => {
        const t = 1 + i;
        map.fromTo(`.link${i}`, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5 }, t)
          .fromTo(`.insight${i}`, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25 }, t)
          .to(`.insight${i}`, { opacity: 0, y: -30, duration: 0.2 }, t + 0.8);
      });
      map.fromTo('.insight-end', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5 }, 7).to('.core-glow', { attr: { r: 75 }, duration: 0.5 }, 7);
      gsap.utils.toArray<HTMLElement>('.bubble').forEach((b, i) => gsap.from(b, { scale: 0.5, opacity: 0, x: i % 2 ? -60 : 60, scrollTrigger: { trigger: b, start: 'top 92%', end: 'top 65%', scrub: true } }));

      // Lock draws itself and snaps shut
      gsap.timeline({ scrollTrigger: { trigger: '.vault', start: 'top 80%', end: 'center center', scrub: 0.8 } })
        .fromTo('.draw', { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.3 })
        .fromTo('.shackle', { y: -28 }, { y: 0, ease: 'back.out(3)' });

      // Portal: rings twist open as you arrive
      const portal = { trigger: '.launch', start: 'top bottom', end: 'bottom bottom', scrub: 1 };
      gsap.fromTo('.gate', { scale: 0.05, rotate: 0 }, { scale: 1, rotate: (i) => i * 9, stagger: 0.03, ease: 'power2.out', scrollTrigger: portal });
      gsap.to('.gates', { rotate: 360, duration: 60, repeat: -1, ease: 'none' });
    });

    return () => {
      mm.revert();
      gsap.ticker.remove(raf);
      lenis?.destroy();
    };
  }, []);

  const serif = "font-['Instrument_Serif',serif] italic font-normal";
  const Icon = SPACES[active][0];
  const h2 = 'font-hero font-extrabold text-[clamp(1.9rem,4vw,3.6rem)] text-center leading-[1.08]';
  const btn = 'rounded-full px-7 py-3.5 font-bold transition-transform hover:scale-105 active:scale-95';

  return (
    <div ref={root} className="force-dark relative min-h-screen overflow-x-clip bg-black text-white">
      <Cinema />

      <header className="fixed top-3 inset-x-3 z-40 mx-auto max-w-5xl flex items-center justify-between rounded-full border border-white/15 bg-black/50 backdrop-blur-xl px-5 py-2">
        <b className="font-hero tracking-widest">LIFELINE</b>
        <div className="flex items-center gap-4 text-sm">
          <button onClick={() => setAppView('login')}>Sign in</button>
          <button onClick={() => setAppView('signup')} className="rounded-full bg-white text-black font-bold px-4 py-2">Get started</button>
        </div>
      </header>

      <section className="hero relative min-h-[100svh] flex items-center overflow-hidden pt-24 pb-16 px-5">
        <img src={evening} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/30 to-black" />
        <div className="hero-body relative mx-auto max-w-6xl w-full grid lg:grid-cols-2 gap-14 items-center">
          <div className="text-center lg:text-left">
            <h1 className="font-hero font-extrabold text-[clamp(2.35rem,4.9vw,4.5rem)] leading-[1.04] tracking-tight" aria-label="Your whole life, finally in sync.">
              {['Your whole', 'life,'].map((line) => (
                <span key={line} className="block overflow-hidden pb-[0.06em]" aria-hidden="true">
                  <span className="hero-reveal block will-change-transform">{line}</span>
                </span>
              ))}
              <span className="block overflow-hidden pb-[0.12em] mt-1" aria-hidden="true">
                <span className={`${serif} hero-reveal block tracking-normal text-[1.12em] will-change-transform`}>
                  finally in sync.
                </span>
              </span>
              <span
                aria-hidden="true"
                className="hero-accent-line block h-[3px] w-28 mx-auto lg:mx-0 mt-4 rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--hero-accent-from), var(--hero-accent-to))' }}
              />
            </h1>
            <p className="mt-6 text-lg md:text-xl max-w-lg mx-auto lg:mx-0">LIFELINE brings study, health, habits and reflection into one calm place, so you can see how your days really go and plan the next one.</p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <button onClick={() => setAppView('signup')} className={`${btn} bg-white text-black`}>Start free</button>
              <a href="#how" className={`${btn} border border-white/40 text-center`}>See how it works</a>
            </div>
          </div>

          <div className="phone-wrap relative mx-auto w-[280px] md:w-[320px]">
            <div className="phone rounded-[3rem] border-[10px] border-neutral-900 bg-[#0b0d17] p-5 pt-3 shadow-[0_50px_100px_-20px_#000] ring-1 ring-white/20">
              <div className="mx-auto mb-4 h-6 w-24 rounded-full bg-black" />
              <p className="text-xs text-white/50">Today (sample)</p>
              <p className={`${serif} text-3xl`}>Good evening</p>
              <div className="relative mx-auto my-3 w-32">
                <svg viewBox="0 0 100 100" className="-rotate-90" fill="none" strokeWidth="9" strokeLinecap="round"><circle cx="50" cy="50" r="42" stroke="#ffffff18" /><circle className="ring-fill" cx="50" cy="50" r="42" stroke="#34d399" pathLength={1} strokeDasharray={1} strokeDashoffset={0.22} /></svg>
                <p className="absolute inset-0 flex items-center justify-center font-hero font-extrabold text-3xl">78%</p>
              </div>
              {[[Moon, 'Sleep', '7h 20m'], [GraduationCap, 'Study', '3h 10m'], [Dumbbell, 'Workout', 'Done']].map(([I, k, v]: any) => (
                <div key={k} className="row mb-2 flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5 text-sm"><I className="w-4 h-4 text-cyan" /><span>{k}</span><b className="ml-auto">{v}</b></div>
              ))}
              <div className="flex items-end gap-2 h-16 mt-3">{[45, 70, 55, 85, 60, 40, 75].map((v, i) => <span key={i} className="col flex-1 rounded-md bg-gradient-to-t from-violet to-cyan" style={{ height: `${v}%` }} />)}</div>
            </div>
            <div className="toast absolute -left-6 md:-left-20 top-24 rounded-2xl bg-white text-black px-4 py-3 text-xs font-semibold shadow-2xl">Exam in 3 days. Revise Signals?</div>
            <div className="toast absolute -right-4 md:-right-16 bottom-20 rounded-2xl bg-white text-black px-4 py-3 text-xs font-semibold shadow-2xl">Short night? Go lighter today.</div>
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 py-28 text-center">
        <h2 className={h2}>What is <span className={serif}>LIFELINE?</span></h2>
        <p className="rise mt-8 text-2xl md:text-4xl leading-snug">Most of us keep study plans in one app, workouts in another and feelings nowhere at all. LIFELINE puts them side by side.</p>
        <p className="rise mt-6 text-lg text-white/70">A late night shows up next to a foggy morning. A good week of training shows up next to better sleep. You get the whole picture, without scores that make you feel guilty.</p>
      </section>

      <section id="how" className="max-w-5xl mx-auto px-5 py-20">
        <h2 className={h2}>How it <span className={serif}>works</span></h2>
        <ol className="mt-14 space-y-6">
          {STEPS.map(([t, d, path], i) => (
            <li key={t} className="rise flex flex-col md:flex-row items-center gap-6 rounded-[2rem] border border-white/15 bg-white/5 p-6 md:p-8 text-center md:text-left overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-24 md:w-28 shrink-0" fill="none" stroke="#00f0ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="stroke" pathLength={1} strokeDasharray={1} d={path} /></svg>
              <div className="min-w-0 flex-1"><p className={`${serif} text-xl md:text-2xl text-white/60`}>Step {i + 1}</p><h3 className="font-hero font-extrabold text-[clamp(1.6rem,3vw,2.5rem)] leading-tight">{t}</h3><p className="mt-2 text-sm md:text-lg text-white/75">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <NoiseToCalm />
      <SceneBreak word="Focus" line="One thing at a time." />
      <SceneBreak word="Rhythm" line="Until the pressure hits." />

      <div className="wheel-wrap relative h-[560vh] motion-reduce:h-auto">
        <section className="sticky top-0 h-[100svh] motion-reduce:static overflow-hidden flex flex-col items-center pt-24">
          <h2 className={h2}>Twelve parts. One you.</h2>
          <div className="relative mt-8 text-center px-6 min-h-[11rem]" aria-live="polite">
            <Icon className="mx-auto mb-3 h-16 w-16 md:h-20 md:w-20 text-cyan" strokeWidth={1.5} />
            <p className="font-hero font-extrabold text-[clamp(1.6rem,3vw,2.5rem)]">{SPACES[active][1]}</p>
            <p className="mt-2 md:text-xl">{SPACES[active][2]}</p>
          </div>
          <div className="wheel absolute left-1/2 -ml-[75vmin] -bottom-[105vmin] h-[150vmin] w-[150vmin] rounded-full border-2 border-dashed border-white/30">
            {SPACES.map(([I, name], i) => (
              <span key={name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${50 + 50 * Math.sin((i * Math.PI) / 6)}%`, top: `${50 - 50 * Math.cos((i * Math.PI) / 6)}%` }}>
                <span className={`face-up flex h-[15vmin] w-[15vmin] items-center justify-center rounded-full text-[7vmin] transition-colors ${i === active ? 'bg-white text-black' : 'bg-neutral-800'}`}><I className="h-[7vmin] w-[7vmin]" /></span>
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="map-wrap relative h-[600vh] motion-reduce:h-auto">
        <section className="sticky top-0 h-[100svh] motion-reduce:static motion-reduce:h-auto overflow-hidden flex flex-col items-center justify-center pt-16 px-4 bg-[radial-gradient(circle,#172554,#000_70%)]">
          <h2 className={h2}>Everything is <span className={serif}>connected</span></h2>
          <svg viewBox="0 0 400 400" className="w-full max-w-[min(92vw,52svh)]" role="img" aria-label="Areas of life linked through LIFELINE">
            {NODES.map((n, i) => <line key={n} x1="200" y1="200" x2={at(i)[0]} y2={at(i)[1]} stroke="#ffffff22" />)}
            {LINKS.map(([a, b], i) => <path key={i} className={`link${i}`} d={`M${at(a)}Q200 200 ${at(b)}`} pathLength={1} strokeDasharray={1} fill="none" stroke={['#00f0ff', '#34d399', '#fbbf24', '#fb7185', '#c084fc', '#38bdf8'][i]} strokeWidth="4" strokeLinecap="round" />)}
            <circle className="core-glow" cx="200" cy="200" r="48" fill="#7c3aed" opacity="0.35" />
            <circle cx="200" cy="200" r="36" fill="white" />
            <text x="200" y="205" textAnchor="middle" fontSize="13" fontWeight="800" fill="black">YOU</text>
            {NODES.map((n, i) => (
              <g key={n} className="node">
                <circle cx={at(i)[0]} cy={at(i)[1]} r="31" fill="#0b1026" stroke="white" strokeWidth="1.5" />
                <text x={at(i)[0]} y={at(i)[1] + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="white">{n}</text>
              </g>
            ))}
          </svg>
          <div className="grid w-full max-w-3xl text-center text-lg md:text-3xl font-bold min-h-[6rem]">
            {LINKS.map(([, , text], i) => <p key={text} className={`insight${i} [grid-area:1/1]`}>{text}</p>)}
            <p className={`insight-end ${serif} [grid-area:1/1] text-[clamp(1.6rem,3.2vw,2.8rem)]`}>This is the bigger picture.</p>
          </div>
          <p className="text-xs text-white/50">Example insights</p>
        </section>
      </div>

      <section className="max-w-6xl mx-auto px-5 py-28">
        <h2 className={h2}>A companion that <span className={serif}>thinks with you</span></h2>
        <p className="rise mt-6 max-w-2xl mx-auto text-center text-lg text-white/70">LIFELINE is more than a place to store records. Over time it learns your habits, goals and struggles, and gives advice based on your real circumstances.</p>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {POWERS.map(([I, t, d]) => (
            <article key={t} className="rise rounded-[2rem] border border-white/15 bg-gradient-to-br from-white/10 to-transparent p-7 transition-colors hover:border-white/50">
              <I className="h-10 w-10 text-cyan" strokeWidth={1.5} />
              <h3 className="mt-6 font-hero font-extrabold text-2xl">{t}</h3>
              <p className="mt-2 text-white/70">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="max-w-2xl mx-auto px-5 py-20">
        <h2 className={h2}>Just <span className={serif}>ask</span></h2>
        <div className="mt-12 flex flex-col gap-4">
          {CHAT.map(([mine, text]) => (
            <p key={text} className={`bubble max-w-[85%] rounded-3xl px-5 py-4 md:text-lg ${mine ? 'self-end rounded-br-md bg-white text-black' : 'self-start rounded-bl-md bg-white/10 border border-white/15'}`}>{text}</p>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-white/50">Example conversation</p>
      </section>

      <Heartbeat />
      <SceneBreak word="Begin" line="Your week, sorted." />

      <section id="privacy" className="vault py-32 px-5 flex flex-col items-center text-center">
        <svg viewBox="0 0 200 220" className="w-56 md:w-72" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path className="shackle draw" pathLength={1} strokeDasharray={1} stroke="white" d="M65 100V70a35 35 0 0 1 70 0v30" />
          <path className="draw" pathLength={1} strokeDasharray={1} stroke="#00f0ff" d="M45 100h110v90H45Z" />
          <path className="draw" pathLength={1} strokeDasharray={1} stroke="#34d399" d="M80 145l15 15 28-30" />
        </svg>
        <h2 className={`${h2} mt-8`}>Your secrets stay yours.</h2>
        <p className="mt-4 max-w-xl text-lg">Your journal is closed to AI unless you open it, and the companion remembers only what you approve.</p>
        <ul className="mt-10 grid md:grid-cols-3 gap-4 max-w-4xl text-left">
          {[['You choose', 'Decide what gets tracked, remembered and reminded.'], ['You can see it', 'Look through what the companion remembers about you.'], ['Goes where you go', 'Designed for both your phone and your desktop.']].map(([t, d]) => (
            <li key={t} className="rise rounded-2xl border border-white/15 p-5"><b className="text-xl">{t}</b><p className="mt-1 text-white/70">{d}</p></li>
          ))}
        </ul>
      </section>

      <section className="px-5 py-32 max-w-5xl mx-auto text-center">
        <p className={`rise ${serif} text-[clamp(1.85rem,4vw,3.4rem)] leading-tight`}>Not another productivity app. A long-term companion for the whole of your life.</p>
        <p className="rise mt-8 text-lg text-white/70 max-w-2xl mx-auto">Our aim is to help you recognise your patterns, measure your growth, get through hard stretches and make better choices about what comes next.</p>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-5 py-24">
        <h2 className={`${h2} mb-10`}>Good <span className={serif}>questions</span></h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="rise border-t border-white/15 py-5"><summary className="cursor-pointer text-xl font-semibold">{q}</summary><p className="mt-3 text-white/70">{a}</p></details>
        ))}
      </section>

      <section className="launch relative h-[100svh] min-h-[560px] flex flex-col items-center justify-center overflow-hidden px-4 text-center">
        <div aria-hidden="true" className="gates absolute inset-0 pointer-events-none">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="absolute inset-0 m-auto flex items-center justify-center">
              <span className="gate block shrink-0 rounded-[28%] border-2" style={{ width: `${34 + i * 10}vmax`, height: `${34 + i * 10}vmax`, borderColor: `hsl(${185 + i * 11} 95% 62% / ${1 - i * 0.06})` }} />
            </span>
          ))}
        </div>
        <div className="relative [text-shadow:0_4px_24px_#000]">
          <h2 className={h2}>Step into <span className={serif}>tomorrow</span></h2>
          <p className="mt-4 text-lg">Your next chapter starts with one entry.</p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
            <button onClick={() => setAppView('signup')} className={`${btn} bg-white text-black`}>Create your account</button>
            <button onClick={() => setAppView('login')} className={`${btn} border border-white/40 bg-black/60`}>I already have one</button>
          </div>
        </div>
      </section>

      <footer className="relative border-t border-white/15 px-5 pt-16 overflow-hidden">
        <div className="mx-auto max-w-6xl grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <b className="font-hero text-2xl tracking-widest">LIFELINE</b>
            <p className="mt-3 max-w-sm text-white/60">A personal life operating system that helps you see the bigger picture and decide what comes next.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-col items-start gap-3 text-white/70">
            <b className="text-white">Explore</b>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#privacy" className="hover:text-white">Privacy</a>
            <a href="#faq" className="hover:text-white">Questions</a>
          </nav>
          <div className="flex flex-col items-start gap-3 text-white/70">
            <b className="text-white">Account</b>
            <button onClick={() => setAppView('signup')} className="hover:text-white">Sign up</button>
            <button onClick={() => setAppView('login')} className="hover:text-white">Sign in</button>
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white">Back to top</button>
          </div>
        </div>
        <div className="mx-auto max-w-6xl mt-12 border-t border-white/10 pt-5 text-sm text-white/50">© 2026 LIFELINE. All rights reserved.</div>
        <p aria-hidden="true" className="font-hero font-extrabold text-center text-[clamp(3rem,13vw,11rem)] leading-[0.85] tracking-tighter mt-8 translate-y-[12%] bg-gradient-to-b from-white/40 to-transparent bg-clip-text text-transparent">LIFELINE</p>
      </footer>
    </div>
  );
}