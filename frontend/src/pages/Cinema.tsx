import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import morning from '@/img/story-morning.jpg';
import evening from '@/img/story-evening.jpg';
import night from '@/img/story-night.jpg';

gsap.registerPlugin(ScrollTrigger);
const MOTION = '(prefers-reduced-motion: no-preference)';

/* Page-wide effects. Render once, as a direct child of the page's root div. */
export function Cinema() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = ref.current!.parentElement!;
    const mm = gsap.matchMedia();
    mm.add(MOTION, () => {
      const q = gsap.utils.selector(page);
      const scrub = (trigger: Element, start = 'top 95%', end = 'top 45%') => ({ trigger, start, end, scrub: 0.6 });

      gsap.fromTo(q('.shutter'), { scaleY: 1 }, { scaleY: 0, duration: 1.5, delay: 0.2, ease: 'power4.inOut' });
      q('h2').forEach((h) => gsap.fromTo(h, { filter: 'blur(18px)', scale: 1.4, y: 40 }, { filter: 'blur(0px)', scale: 1, y: 0, scrollTrigger: scrub(h) }));
      q('.lifeline-card, .lifeline-glass').forEach((c, i) => {
        if (c.closest('.hero-mock')) return;
        (c as HTMLElement).style.transition = 'border-color .3s';
        gsap.from(c, { rotateX: -55, rotateY: i % 2 ? 25 : -25, scale: 0.7, transformPerspective: 900, scrollTrigger: scrub(c, 'top 100%', 'top 65%') });
      });
      q('.story-timeline .lifeline-card').forEach((c, i) => gsap.from(c, { xPercent: i % 2 ? 60 : -60, scrollTrigger: scrub(c, 'top 100%', 'top 60%') }));
    }, page);
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="motion-reduce:hidden">
      <div className="shutter fixed inset-x-0 top-0 z-50 h-1/2 origin-top bg-black pointer-events-none" />
      <div className="shutter fixed inset-x-0 bottom-0 z-50 h-1/2 origin-bottom bg-black pointer-events-none" />
    </div>
  );
}

const PRESSURE = ['DEADLINE', 'LAB FILE', 'BACKLOG', 'VIVA', '2% BATTERY', 'MISSED CLASS', 'REPLY!!', 'ALARM'];
// colour, mouth, left brow, right brow
const MOODS = [
  ['#34d399', 'M76 150Q100 172 124 150', 'M66 108Q78 100 90 108', 'M110 108Q122 100 134 108'],
  ['#fbbf24', 'M78 156Q100 156 122 156', 'M66 106Q78 106 90 106', 'M110 106Q122 106 134 106'],
  ['#fb923c', 'M76 164Q100 144 124 164', 'M66 108Q78 100 90 98', 'M110 98Q122 100 134 108'],
  ['#ef4444', 'M72 172Q100 134 128 172', 'M66 94Q78 102 92 114', 'M108 114Q122 102 134 94'],
];
const BLOCKS = ['Lecture', 'Revise', 'Lab', 'Gym', 'Lunch', 'Project', 'Rest', 'Read', 'Walk', 'Sleep', 'Practice', 'Family', 'Code', 'Journal', 'Free'];
const COLORS = ['#00f0ff', '#a855f7', '#34d399', '#fbbf24', '#fb7185'];

/* Three chapters, three different styles: photos, pressure, timetable */
export function SceneBreak({ word, line }: { word: string; line: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add(MOTION, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
      gsap.fromTo('.title > *', { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, scrollTrigger: { trigger: ref.current, start: 'top 80%', end: 'top top', scrub: 0.6 } });
      tl.to('.title', { scale: 9, opacity: 0, duration: 1.2, ease: 'power3.in' }, 0.3);
      const say = (sel: string, at: number, out?: number) => {
        tl.fromTo(sel, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.4 }, at);
        if (out) tl.to(sel, { opacity: 0, y: -60, duration: 0.3 }, out);
      };

      if (word === 'Focus') {
        // Photo story: wipes, zoom and captions
        gsap.utils.toArray<HTMLElement>('.shot').forEach((el, i) => {
          tl.fromTo(el, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 1 }, 1.4 + i * 1.5)
            .fromTo(el.querySelector('img'), { scale: 1.6 }, { scale: 1, duration: 1.5 }, 1.4 + i * 1.5);
          say(`.cap${i}`, 1.8 + i * 1.5, i < 2 ? 2.8 + i * 1.5 : undefined);
        });
      } else if (word === 'Rhythm') {
        // Pressure: words slam in, head scribbles, screen shakes
        say('.s0', 1.5, 3);
        tl.fromTo('.head', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.5 }, 1.4);
        // Calm, burdened, stressed, on fire, then calm again
        const mood = (k: number, at: number) => {
          const [color, mouth, left, right] = MOODS[k];
          tl.to('.face', { stroke: color, duration: 0.4 }, at)
            .to('.skin', { fill: color, duration: 0.4 }, at)
            .to('.mouth', { attr: { d: mouth }, duration: 0.4 }, at)
            .to('.browL', { attr: { d: left }, duration: 0.4 }, at)
            .to('.browR', { attr: { d: right }, duration: 0.4 }, at)
            .to('.mood', { opacity: (n: number) => (n === k ? 1 : 0), duration: 0.2 }, at);
        };
        mood(1, 2.2);
        tl.fromTo('.sweat', { opacity: 0, y: -12 }, { opacity: 1, y: 10, duration: 0.6 }, 2.2);
        mood(2, 3);
        tl.fromTo('.scribble', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.5 }, 2.9)
          .fromTo('.shout', { scale: 6, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.18, duration: 0.3 }, 2.6);
        mood(3, 3.9);
        tl.to(['.sweat', '.scribble'], { opacity: 0, duration: 0.3 }, 3.9)
          .fromTo('.fire', { scale: 0, opacity: 0, transformOrigin: '50% 100%' }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, 3.9)
          .to('.shake', { x: 'random(-14, 14)', y: 'random(-10, 10)', duration: 0.08, repeat: 15, repeatRefresh: true, yoyo: true }, 3.9)
          .fromTo('.red', { opacity: 0 }, { opacity: 1, duration: 1.5 }, 3);
        gsap.to('.flame', { scaleY: 1.18, scaleX: 0.92, transformOrigin: '50% 100%', duration: 0.18, repeat: -1, yoyo: true, stagger: 0.07 });
        say('.s1', 3.3, 5);
        tl.to('.shout', { y: '100vh', rotate: 'random(-90, 90)', stagger: 0.08, duration: 0.8, ease: 'power2.in' }, 5)
          .to(['.fire', '.red'], { opacity: 0, duration: 0.5 }, 5.2);
        mood(0, 5.4);
        say('.s2', 5.6);
      } else {
        // Assurance: a messy week snaps into a timetable
        say('.s0', 1.3, 3);
        tl.from('.day', { opacity: 0, y: -30, stagger: 0.1, duration: 0.3 }, 1.4)
          .from('.block', { x: 'random(-400, 400)', y: 'random(-300, 300)', rotate: 'random(-180, 180)', scale: 1.6, opacity: 0, duration: 0.4 }, 1.6)
          .fromTo('.block', { borderRadius: 40 }, { borderRadius: 12, duration: 0.5 }, 2.6);
        say('.s1', 3.3, 4.8);
        tl.fromTo('.tick', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, 4.8);
        say('.s2', 5.1);
      }
      tl.to({}, { duration: 0.8 });
    });
    return () => mm.revert();
  }, [word]);

  const big = 'font-hero font-extrabold leading-tight';
  const bottom = `absolute inset-x-5 bottom-[6%] z-20 text-center text-[clamp(1.4rem,3vw,2.6rem)] ${big} [text-shadow:0_4px_30px_#000]`;
  const say = (i: number, text: string) => <p key={i} className={`s${i} ${bottom} motion-reduce:static motion-reduce:mt-8`}>{text}</p>;

  return (
    <div ref={ref} className="relative h-[600vh] motion-reduce:h-auto">
      <section className="sticky top-0 h-[100svh] motion-reduce:static motion-reduce:h-auto motion-reduce:py-24 overflow-hidden bg-black text-white">
        <div className="title absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-5 motion-reduce:static">
          <h3 className={`${big} uppercase text-[clamp(3.2rem,11vw,8.5rem)] tracking-tighter`}>{word}</h3>
          <p className="text-base md:text-2xl font-semibold">{line}</p>
        </div>

        {word === 'Focus' && (
          <>
            {([[morning, 'Morning. One subject.'], [evening, 'Evening. One workout.'], [night, 'Night. One quiet page.']] as const).map(([src, text], i) => (
              <div key={src} className="motion-reduce:hidden">
                <div className="shot absolute inset-0 overflow-hidden"><img src={src} alt="" className="h-full w-full object-cover opacity-80" /></div>
                <p className={`cap${i} ${bottom}`}>{text}</p>
              </div>
            ))}
          </>
        )}

        {word === 'Rhythm' && (
          <>
            <div className="red absolute inset-0 opacity-0 bg-[radial-gradient(circle,transparent_20%,#7f1d1d)]" />
            <div className="shake absolute inset-0 motion-reduce:hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="head w-[60vmin] max-w-md">
                  <svg viewBox="0 0 200 220" className="block w-full overflow-visible" fill="none" strokeLinecap="round">
                    <g className="fire opacity-0">
                      <path className="flame" fill="#f97316" d="M30 150C5 100 40 80 40 50q20 20 22 40Q60 30 100 0q0 40 30 60 5-25 22-35-5 35 15 55 22 30 3 70Z" />
                      <path className="flame" fill="#fbbf24" d="M52 120C40 90 65 75 68 52q12 16 14 28 2-30 22-50 2 32 24 48 8-14 16-18-4 28 8 60Z" />
                    </g>
                    <g className="face" stroke="#34d399" strokeWidth="5">
                      <circle className="skin" cx="100" cy="130" r="62" fill="#34d399" style={{ fillOpacity: 0.25 }} />
                      <path className="browL" d={MOODS[0][2]} />
                      <path className="browR" d={MOODS[0][3]} />
                      <path d="M78 122v3M122 122v3" strokeWidth="10" />
                      <path className="mouth" d={MOODS[0][1]} />
                    </g>
                    <path className="sweat opacity-0" fill="#38bdf8" d="M152 92q14 20 0 26-14-6 0-26Z" />
                    <path className="scribble" pathLength={1} strokeDasharray={1} strokeDashoffset={1} stroke="white" strokeWidth="3" d="M62 60C40 10 150 80 120 30S50 65 90 25s90 50 40 40S70 15 130 20s30 60-20 35S60 40 150 55" />
                  </svg>
                  <div className="grid mt-3 text-center text-lg md:text-2xl font-bold">
                    {['Doing fine', 'A bit heavy', 'Too much', 'On fire'].map((m, k) => <span key={m} className={`mood [grid-area:1/1] ${k ? 'opacity-0' : ''}`}>{m}</span>)}
                  </div>
                </div>
              </div>
              {PRESSURE.map((t, i) => (
                <span key={t} className={`shout absolute ${big} text-[clamp(1.1rem,2.6vw,2.4rem)]`} style={{ [i % 2 ? 'right' : 'left']: '5%', top: `${[11, 19, 70, 77][Math.floor(i / 2)]}%`, rotate: `${i % 2 ? 9 : -9}deg` }}>{t}</span>
              ))}
            </div>
            {say(0, 'Then it all arrives at once.')}
            {say(1, 'Why is everything due today?!')}
            {say(2, 'Breathe. Let’s sort it, one piece at a time.')}
          </>
        )}

        {word === 'Begin' && (
          <>
            <div className="absolute inset-x-3 top-[16%] mx-auto max-w-4xl grid grid-cols-5 gap-1.5 md:gap-3 motion-reduce:static">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <span key={d} className="day text-center font-bold">{d}</span>)}
              {BLOCKS.map((t, i) => (
                <span key={t} className="block h-[11svh] min-h-12 flex items-center justify-center rounded-xl text-black text-[11px] md:text-base font-bold" style={{ background: COLORS[(i * 2) % 5] }}>{t}</span>
              ))}
              <svg viewBox="0 0 100 60" className="col-span-5 mx-auto h-[10svh]" fill="none" stroke="#34d399" strokeWidth="7" strokeLinecap="round">
                <path className="tick" pathLength={1} strokeDasharray={1} d="M20 32l20 20L80 8" />
              </svg>
            </div>
            {say(0, 'Here is your week, in pieces.')}
            {say(1, 'Now every piece has a place.')}
            {say(2, 'You’ve got time. We’ll help you keep it.')}
          </>
        )}
      </section>
    </div>
  );
}