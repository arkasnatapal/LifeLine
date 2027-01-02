import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLifeline } from '@/store/LifelineContext';
import type { AccentPalette, UserPreferences } from '@/types/lifeline';

const FOCUS = ['Exam prep & study focus', 'Fitness & strength', 'Deep work & building', 'Balance & recovery', 'Daily consistency', 'Mindfulness & clarity'];
const SPACES = ['Study', 'Sleep', 'Fitness', 'Food', 'Mood', 'Journal', 'Goals', 'People'];
const PALETTES: [AccentPalette, string, string][] = [['cyan', 'Ocean', '#22d3ee'], ['violet', 'Iris', '#c084fc'], ['emerald', 'Sage', '#34d399'], ['amber', 'Amber', '#fbbf24'], ['rose', 'Rose', '#fb7185'], ['indigo', 'Cobalt', '#818cf8']];
const VOICES: [UserPreferences['aiTone'], string, string][] = [
  ['calm_supportive', 'Calm & supportive', 'Let’s keep today light. One focused block and an easy walk.'],
  ['concise_direct', 'Concise & direct', 'Revise 40 minutes. Then mobility. Bed by 11.'],
  ['analytical', 'Analytical', 'Let’s compare your sleep with your focus and plan from there.'],
  ['warm_conversational', 'Warm & friendly', 'Rough nights happen! Grab one small win and go easy.'],
];
const ACTS = [
  ['Scattered.', 'a thousand little things, all at once.', 'Gather them'],
  ['You.', 'say your name, and watch the light listen.', 'That’s me'],
  ['A shape.', 'what are you becoming right now?', 'This one'],
  ['A universe.', 'choose what travels around you.', 'Set them in motion'],
  ['A rhythm.', 'raise each pillar only as high as feels kind.', 'That’s my pace'],
  ['A voice.', 'how should the light speak to you?', 'I like this one'],
  ['A life.', 'gathered, and yours.', 'Enter LIFELINE'],
];
const LAST = ACTS.length - 1;

type Art = { name: string; focus: number; orbit: number; levels: number[]; tone: number };

/* Draws each scene as a stencil; the particles then fly into its lit pixels */
function stencil(step: number, a: Art): [number, number][] {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 360;
  const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineWidth = 16;
  g.lineCap = g.lineJoin = 'round';
  const path = (d: string) => g.stroke(new Path2D(d));
  const dot = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const star = (s: number) => {
    g.save(); g.translate(300, 180); g.scale(s, s);
    g.fill(new Path2D('M0-34C5.5-8.5 8.5-5.5 34 0 8.5 5.5 5.5 8.5 0 34-5.5 8.5-8.5 5.5-34 0-8.5-5.5-5.5-8.5 0-34Z'));
    g.restore();
  };
  if (step === 1) {
    const text = a.name.trim().slice(0, 12) || '?';
    g.font = '800 150px sans-serif';
    g.font = `800 ${Math.min(190, (150 * 540) / g.measureText(text).width)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 300, 180);
  }
  if (step === 2) {
    path([
      'M300 100Q230 60 150 90V270Q230 240 300 280Q370 240 450 270V90Q370 60 300 100V280', // book
      'M190 180H410M190 110V250M150 140V220M410 110V250M450 140V220', // dumbbell
      'M200 280V200H300V280ZM300 280V200H400V280ZM250 200V120H350V200Z', // blocks
      'M300 80V280M230 280H370M160 120H440M160 120L120 210H200ZM440 120L400 210H480Z', // balance
      'M130 270H200V220H270V170H340V120H410V80H470', // steps
      'M300 180m-40 0a40 40 0 1 0 80 0a40 40 0 1 0-80 0M300 180m-120 0a120 120 0 1 0 240 0a120 120 0 1 0-240 0', // ripples
    ][a.focus]);
  }
  if (step === 3) {
    star(2);
    g.lineWidth = 5;
    g.beginPath(); g.arc(300, 180, 140, 0, 7); g.stroke();
    for (let i = 0; i < a.orbit; i++) {
      const t = (i / a.orbit) * Math.PI * 2 - Math.PI / 2;
      dot(300 + 140 * Math.cos(t), 180 + 140 * Math.sin(t), 24);
    }
  }
  if (step === 4) a.levels.forEach((v, i) => g.fillRect(105 + i * 110, 320 - (40 + v * 260), 60, 40 + v * 260));
  if (step === 5) {
    for (let i = 0; i < 31; i++) {
      const wave = [Math.sin(i / 4), i % 2 ? 0.9 : 0.25, (i % 8) / 8, Math.sin(i / 2) * Math.sin(i / 9)][a.tone];
      const h = 30 + Math.abs(wave) * 200;
      g.fillRect(70 + i * 15, 180 - h / 2, 8, h);
    }
  }
  if (step === LAST) {
    star(3.2);
    path('M245 38A152 152 0 1 1 205 306');
    dot(162, 127, 13); dot(170, 252, 18);
    g.lineWidth = 5;
    g.beginPath(); g.ellipse(300, 180, 125, 52, -0.4, 0, 7); g.stroke();
  }
  const data = g.getImageData(0, 0, 600, 360).data;
  const points: [number, number][] = [];
  for (let y = 0; y < 360; y += 5) for (let x = 0; x < 600; x += 5) if (data[(y * 600 + x) * 4 + 3] > 128) points.push([x, y]);
  return points.sort(() => Math.random() - 0.5);
}

function Stardust({ step, art, colour }: { step: number; art: Art; colour: string }) {
  const look = useRef(colour);
  look.current = colour;
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef<[number, number][]>([]);
  const burst = useRef(true);
  const key = JSON.stringify([step, art]);

  useEffect(() => { target.current = step ? stencil(step, art) : []; }, [key]);
  useEffect(() => { burst.current = true; }, [step]);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dust = Array.from({ length: 1400 }, () => ({ x: Math.random() * 600, y: Math.random() * 360, vx: 0, vy: 0, s: Math.random() * 2 * Math.PI }));
    const mouse = { x: -999, y: -999 };
    let w = 0, h = 0, k = 1, frame = 0;
    const size = () => {
      const d = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * d; canvas.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      k = Math.min(w / 600, h / 360);
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left - (w - 600 * k) / 2) / k;
      mouse.y = (e.clientY - r.top - (h - 360 * k) / 2) / k;
    };
    const draw = (time: number) => {
      const t = still ? 0 : time / 1000;
      g.clearRect(0, 0, w, h);
      const colour = look.current;
      const points = target.current;
      dust.forEach((p, i) => {
        const aim = points[i % (points.length || 1)];
        const spare = !aim || i >= points.length * 2;
        const tx = spare ? 300 + Math.sin(p.s * 7 + t * 0.2) * (120 + (i % 240)) : aim[0] + Math.sin(t * 2 + p.s) * 2;
        const ty = spare ? 180 + Math.cos(p.s * 3 + t * 0.3) * (60 + (i % 130)) : aim[1] + Math.cos(t * 2 + p.s) * 2;
        if (burst.current && !still) { p.vx += Math.cos(p.s) * 14; p.vy += Math.sin(p.s) * 14; }
        const dx = p.x - mouse.x, dy = p.y - mouse.y, near = Math.hypot(dx, dy);
        if (near < 60) { p.vx += dx / (near + 1); p.vy += dy / (near + 1); }
        p.vx = (p.vx + (tx - p.x) * 0.012) * 0.86;
        p.vy = (p.vy + (ty - p.y) * 0.012) * 0.86;
        p.x = still ? tx : p.x + p.vx;
        p.y = still ? ty : p.y + p.vy;
        const x = (w - 600 * k) / 2 + p.x * k;
        const y = (h - 360 * k) / 2 + p.y * k;
        const glow = spare ? 0.4 : 0.85 + 0.15 * Math.sin(t * 3 + p.s);
        g.fillStyle = i % 6 ? colour : '#fff';
        g.globalAlpha = glow * 0.22; // soft halo
        g.fillRect(x - 2.5, y - 2.5, 7.5, 7.5);
        g.globalAlpha = glow;
        g.fillRect(x, y, 2.6, 2.6);
      });
      burst.current = false;
      frame = requestAnimationFrame(draw);
    };
    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    size();
    frame = requestAnimationFrame(draw);
    window.addEventListener('pointermove', move);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); window.removeEventListener('pointermove', move); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="block h-full w-full" />;
}

export function OnboardingPage() {
  const { state, updatePreferences, completeOnboarding } = useLifeline();
  const p = state.preferences;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(p.displayName && p.displayName !== 'Demo User' && p.displayName !== 'You' ? p.displayName : '');
  const [focus, setFocus] = useState(Math.max(0, FOCUS.indexOf(p.primaryFocus)));
  const [spaces, setSpaces] = useState(['Study', 'Sleep']);
  const [study, setStudy] = useState(Math.max(1, Math.min(8, Math.round((p.dailyStudyTargetMin || 240) / 60))));
  const [water, setWater] = useState(p.dailyWaterTargetMl || 2800);
  const [protein, setProtein] = useState(p.dailyProteinTargetG || 110);
  const [kcal, setKcal] = useState(p.dailyCalorieTarget || 2200);
  const [tone, setTone] = useState(Math.max(0, VOICES.findIndex((v) => v[0] === p.aiTone)));

  const [outro, setOutro] = useState(0); // 0 story, 1 rolling words, 2 zoom into the app
  const [line, setLine] = useState(0);
  const colour = PALETTES.find((c) => c[0] === (p.accentPalette ?? 'cyan'))![2];
  const rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)).join(' ');
  const flip = step % 2 === 1;

  const art: Art = { name, focus, orbit: spaces.length, tone, levels: [(study - 1) / 7, (water - 1500) / 3000, (protein - 40) / 140, (kcal - 1400) / 2000] };
  const finish = () =>
    completeOnboarding({
      displayName: name.trim() || p.displayName,
      primaryFocus: FOCUS[focus],
      dailyStudyTargetMin: study * 60,
      dailyWaterTargetMl: water,
      dailyProteinTargetG: protein,
      dailyCalorieTarget: kcal,
      aiTone: VOICES[tone][0],
      accentPalette: p.accentPalette ?? 'cyan',
      theme: p.theme,
      onboardingCompleted: true,
    });
  const next = () => {
    if (step < LAST) setStep(step + 1);
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else setOutro(1);
  };
  const roll = [
    'Setting up your environment',
    `Tuning your ${FOCUS[focus].toLowerCase()}`,
    `Placing ${spaces.length} ${spaces.length === 1 ? 'space' : 'spaces'} in orbit`,
    `Finding your ${VOICES[tone][1].toLowerCase()} voice`,
    'We are all set.',
  ];
  const final = line === roll.length - 1;
  useEffect(() => {
    if (!outro) return;
    if (outro === 2) {
      const done = setTimeout(finish, 750);
      return () => clearTimeout(done);
    }
    const timer = setTimeout(() => (final ? setOutro(2) : setLine(line + 1)), final ? 1100 : 700);
    return () => clearTimeout(timer);
  }, [outro, line]);
  const pick = (on: boolean) => `border-b-2 px-2 py-2 text-sm font-semibold transition-colors ${on ? 'border-[rgb(var(--accent-cyan))] text-white' : 'border-white/25 text-white/70'}`;

  return (
    <div className="force-dark min-h-[100svh] flex flex-col overflow-x-hidden bg-black text-white text-center" style={{ '--accent-cyan': rgb } as React.CSSProperties}>
      <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0"
        style={{ background: `radial-gradient(60vmax at 25% 35%, ${colour}26, transparent 70%), radial-gradient(50vmax at 85% 80%, ${colour}1a, transparent 70%)` }}
        animate={{ opacity: [0.6, 1, 0.6], scale: [1, 1.08, 1] }} transition={{ duration: 9, repeat: Infinity }} />
      {outro > 0 && (
        <div role="status" className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-black">
          <motion.div className="relative h-48 w-full overflow-hidden" animate={outro === 2 ? { scale: 14, opacity: 0 } : { scale: 1, opacity: 1 }}
            style={outro === 2 ? { overflow: 'visible' } : undefined} transition={{ duration: 0.75, ease: [0.7, 0, 0.84, 0] }}>
            <AnimatePresence initial>
              <motion.p key={line} initial={{ y: '100%', opacity: 0 }} animate={{ y: '0%', opacity: 1 }} exit={{ y: '-100%', opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className={`absolute inset-0 flex items-center justify-center px-6 ${final
                  ? 'font-hero font-extrabold text-[clamp(2.4rem,7vw,5rem)] leading-none tracking-tighter'
                  : "font-['Instrument_Serif',serif] italic text-3xl md:text-5xl text-white/85"}`}>
                {roll[line]}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        </div>
      )}
      <header className="relative flex items-center justify-center px-5 py-6">
        <span className="font-hero text-lg font-extrabold tracking-[0.16em]">LIFELINE</span>
        {/* <button type="button" className="text-sm text-white/60" onClick={() => completeOnboarding({ onboardingCompleted: true })}>Skip</button> */}
      </header>

      <div className="relative flex-1 flex flex-col md:block md:min-h-[640px]">
      {/* stars and words trade sides on desktop; stacked on phones */}
      <div className={`h-[36svh] md:absolute md:inset-y-0 md:left-0 md:h-auto md:w-1/2 transition-transform duration-1000 ease-in-out ${flip ? 'md:translate-x-full' : ''}`}>
        <Stardust step={step} art={art} colour={colour} />
      </div>

      <main className={`flex-1 px-5 pb-6 flex md:absolute md:inset-y-0 md:left-0 md:w-1/2 md:overflow-y-auto transition-all duration-1000 ease-in-out ${flip ? '' : 'md:translate-x-full'} ${outro ? 'opacity-0 pointer-events-none' : ''}`}>
      <motion.div key={step} initial={{ opacity: 0, x: flip ? -50 : 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.25 }}
        className="m-auto w-full max-w-xl flex flex-col items-center gap-5">
        <div aria-live="polite">
          <h1 className="font-hero font-extrabold text-[clamp(2.4rem,7vw,5rem)] leading-none tracking-tighter">{ACTS[step][0]}</h1>
          <p className="font-['Instrument_Serif',serif] italic text-xl md:text-3xl text-white/75">{ACTS[step][1]}</p>
        </div>

        {step === 1 && (
          <input autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && next()}
            placeholder="Your name…" aria-label="Your name" className="bg-transparent border-b-2 border-[rgb(var(--accent-cyan))] text-center font-hero font-bold text-2xl outline-none" />
        )}
        {step === 2 && (
          <div className="flex flex-wrap justify-center gap-4">
            {FOCUS.map((f, i) => <button key={f} type="button" aria-pressed={focus === i} className={pick(focus === i)} onClick={() => setFocus(i)}>{f}</button>)}
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-wrap justify-center gap-4">
            {SPACES.map((s) => (
              <button key={s} type="button" aria-pressed={spaces.includes(s)} className={pick(spaces.includes(s))}
                onClick={() => setSpaces(spaces.includes(s) ? spaces.filter((x) => x !== s) : [...spaces, s])}>{s}</button>
            ))}
          </div>
        )}
        {step === 4 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
            {([
              ['Study', `${study}h`, study, 1, 8, 1, setStudy],
              ['Water', `${(water / 1000).toFixed(1)}L`, water, 1500, 4500, 100, setWater],
              ['Protein', `${protein}g`, protein, 40, 180, 5, setProtein],
              ['Calories', `${kcal}`, kcal, 1400, 3400, 50, setKcal],
            ] as const).map(([label, shown, value, min, max, by, set]) => (
              <label key={label} className="text-xs text-white/60">
                <span className="block font-hero text-xl font-extrabold text-[rgb(var(--accent-cyan))]">{shown}</span>{label}
                <input type="range" min={min} max={max} step={by} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full" />
              </label>
            ))}
          </div>
        )}
        {step === 5 && (
          <>
            <div className="flex flex-wrap justify-center gap-4">
              {VOICES.map(([id, label], i) => <button key={id} type="button" aria-pressed={tone === i} className={pick(tone === i)} onClick={() => setTone(i)}>{label}</button>)}
            </div>
            <p>“{VOICES[tone][2]}”</p>
            <div className="flex gap-3">
              {PALETTES.map(([id, label, colour]) => (
                <button key={id} type="button" aria-label={label} aria-pressed={(p.accentPalette ?? 'cyan') === id} onClick={() => updatePreferences({ accentPalette: id })}
                  className={`h-7 w-7 rounded-full ${(p.accentPalette ?? 'cyan') === id ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`} style={{ background: colour }} />
              ))}
            </div>
            <p className="max-w-md rounded-2xl border border-[rgb(var(--accent-cyan)/0.3)] bg-[rgb(var(--accent-cyan)/0.08)] px-4 py-3 text-xs leading-relaxed text-white/85">
              <strong className="text-[rgb(var(--accent-cyan))]">7-Day Calibration Tip:</strong> Log your day for{' '}
              <strong>7 continuous days</strong> (sleep, study, meals, mood &amp; energy) so LIFELINE can accurately recognize your personal rhythm and peak focus hours.
            </p>
          </>
        )}

        <div className="flex items-center gap-5">
          {step > 0 && <button type="button" className="text-sm text-white/60" onClick={() => setStep(step - 1)}>Back</button>}
          <button type="button" onClick={next} className="rounded-full border border-[rgb(var(--accent-cyan))] px-8 py-3.5 font-bold transition-colors hover:bg-[rgb(var(--accent-cyan))] hover:text-black">{ACTS[step][2]}</button>
        </div>
      </motion.div>
      </main>
      </div>
    </div>
  );
}