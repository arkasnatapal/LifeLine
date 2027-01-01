import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { VoiceProfileId } from '@/lib/voices';

export function VoiceAvatarSvg({
  id,
  className = 'h-12 w-12',
  speaking,
}: {
  id: VoiceProfileId;
  className?: string;
  /** Optional: pass your audio's playing state for exact timing */
  speaking?: boolean;
}) {
  const accent = 'rgb(var(--accent-cyan))';
  const accentSoft = 'rgb(var(--accent-cyan) / 0.16)';
  const accentSky = 'rgb(var(--accent-sky))';
  const ref = useRef<SVGSVGElement>(null);
  const still = useReducedMotion();
  const [plays, setPlays] = useState(0);

  // Talk on click: at least 3s, and for as long as the browser voice is speaking
  useEffect(() => {
    const svg = ref.current!;
    const target: Element = svg.closest('button, [role="button"], [role="radio"]') ?? svg;
    let timer = 0;
    const play = () => {
      setPlays((n) => n + 1);
      clearInterval(timer);
      const started = Date.now();
      timer = window.setInterval(() => {
        if (Date.now() - started < 3000 || window.speechSynthesis?.speaking) return;
        clearInterval(timer);
        setPlays(0);
      }, 150);
    };
    target.addEventListener('click', play);
    return () => {
      clearInterval(timer);
      target.removeEventListener('click', play);
    };
  }, []);

  const on = (speaking ?? plays > 0) && !still;
  // While talking, each movement loops; afterwards it settles back to rest
  const act = (frames: Record<string, number[]>, duration = 1.6) => ({
    animate: on ? frames : Object.fromEntries(Object.entries(frames).map(([k, v]) => [k, v[0]])),
    transition: on ? { duration, ease: 'easeInOut' as const, repeat: Infinity } : { duration: 0.25 },
  });
  const wave = act({ opacity: [1, 0.3, 1, 0.5, 1], scaleY: [1, 1.35, 0.8, 1.25, 1], x: [0, 2, 0, 2, 0] }, 0.9);

  // An open mouth that changes shape like syllables; a smile when quiet
  const mouth = (smile: string, y: number) =>
    on ? (
      <motion.ellipse cx="32" cy={y} fill={accent} initial={{ rx: 3, ry: 1 }}
        animate={{ rx: [3, 2.4, 3.6, 2, 3.2, 2.6, 3.8, 3], ry: [0.8, 2.8, 1.2, 3.2, 0.6, 2.4, 1.6, 0.8] }}
        transition={{ duration: 1.1, repeat: Infinity }} />
    ) : (
      <path d={smile} stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
    );

  // Always alive: natural blinking, plus raised brows while talking
  const eyes = (
    <>
      <motion.g animate={still ? undefined : { scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 3.4, times: [0, 0.92, 0.96, 1], repeat: Infinity, delay: id.length * 0.3 }}>
        <circle cx="28.5" cy="28" r="1.4" fill={accent} />
        <circle cx="35.5" cy="28" r="1.4" fill={accent} />
      </motion.g>
      <motion.path {...act({ y: [0, -1.4, 0, -0.8, 0] }, 1.4)} d="M27 25.5h3M34 25.5h3" stroke={accent} strokeWidth="1" strokeLinecap="round" />
    </>
  );

  // Two distinct female & two distinct male custom SVG avatars
  return (
    <svg ref={ref} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={`${className} cursor-pointer`}>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={accentSoft} stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />

      {/* ripple from the tap */}
      {on && (
        <motion.circle key="ring" cx="32" cy="29" fill="none" stroke={accent} strokeWidth="1.5"
          initial={{ r: 10, opacity: 0.9 }} animate={{ r: 29, opacity: 0 }} transition={{ duration: 1.3, ease: 'easeOut', repeat: Infinity }} />
      )}

      <motion.g animate={still ? undefined : { y: [0, -0.9, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
        {id === 'aria' && (
          <>
            <motion.g {...act({ rotate: [0, -6, 5, -3, 0], y: [0, -1.5, 0, -1, 0] })}>
              <path d="M18 32C18 20 24 14 32 14C40 14 46 20 46 32V42C46 44 43 45 41 44V34C41 28 38 23 32 23C26 23 23 28 23 34V44C21 45 18 44 18 42V32Z" fill={accent} fillOpacity="0.35" />
              <circle cx="32" cy="29" r="9.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
              {eyes}
              {mouth('M27.5 31.5C29 33.5 35 33.5 36.5 31.5', 33)}
            </motion.g>
            <path d="M19 52C21.5 45 26 42 32 42C38 42 42.5 45 45 52" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            <motion.path {...wave} d="M51 26C53 29 53 35 51 38" stroke={accentSky} strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}

        {id === 'maya' && (
          <>
            <motion.circle {...act({ x: [0, 3, -2, 2, 0], y: [0, -3, 1, -2, 0] })} cx="46" cy="20" r="6" fill={accentSky} fillOpacity="0.45" stroke={accentSky} strokeWidth="1.5" />
            <motion.g {...act({ y: [0, -4, 0, -2, 0], rotate: [0, 5, -4, 2, 0] })}>
              <path d="M21 28C21 19 26 15 32 15C38 15 43 19 43 28L41 34H23L21 28Z" fill={accent} fillOpacity="0.4" />
              <circle cx="32" cy="29" r="9.2" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
              <path d="M23 25C27 21 37 21 41 25" stroke={accent} strokeWidth="2" strokeLinecap="round" />
              {eyes}
              {mouth('M28 31.5C29.5 33.8 34.5 33.8 36 31.5', 33)}
            </motion.g>
            <path d="M20 52C22.5 44.5 26.5 42 32 42C37.5 42 41.5 44.5 44 52" fill={accentSky} fillOpacity="0.25" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            <motion.path {...act({ rotate: [0, 180, 360], scale: [1, 1.5, 1] })} d="M13 18L14.5 21.5L18 23L14.5 24.5L13 28L11.5 24.5L8 23L11.5 21.5Z" fill={accent} />
          </>
        )}

        {id === 'orion' && (
          <>
            <motion.g {...act({ y: [0, 2.5, 0, 2, 0] })}>
              <path d="M22 25C22 18.5 26.2 14.5 32 14.5C37.8 14.5 42 18.5 42 25L41 28H23L22 25Z" fill={accent} fillOpacity="0.48" />
              <circle cx="32" cy="29" r="9.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
              {eyes}
              {mouth('M28.5 32.5C30 34 34 34 35.5 32.5', 33)}
              <path d="M24 31.5C24.8 36.2 28 38.8 32 38.8C36 38.8 39.2 36.2 40 31.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            </motion.g>
            <path d="M17.5 52C20 44.5 25.2 41.5 32 41.5C38.8 41.5 44 44.5 46.5 52" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
            <motion.path {...act({ scaleY: [1, 1.7, 0.6, 1.5, 1] })} d="M12 27V37" stroke={accentSky} strokeWidth="2.2" strokeLinecap="round" />
            <motion.path {...act({ scaleY: [1, 0.5, 1.5, 0.7, 1] })} d="M52 24V40" stroke={accentSky} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {id === 'leo' && (
          <>
            <motion.g {...act({ rotate: [0, 8, -6, 4, 0] })}>
              <motion.path {...act({ y: [0, -2.5, 0, -1.5, 0] })} d="M21 26C21 17.5 27 13.5 34.5 14.5C39.5 15.2 43 18.8 43 25L41.5 27C37 22.5 27.5 22 22.5 27L21 26Z" fill={accentSky} fillOpacity="0.52" />
              <circle cx="32" cy="29" r="9.2" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
              {eyes}
              {mouth('M28 31.5C29.5 33.6 34.5 33.6 36 31.5', 33)}
            </motion.g>
            <path d="M18.5 52C21 45 25.8 42 32 42C38.2 42 43 45 45.5 52" fill={accentSky} fillOpacity="0.28" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            <motion.path {...act({ scaleY: [1, 2, 0.5, 1.7, 1] }, 1.2)} d="M50 28V36" stroke={accent} strokeWidth="2" strokeLinecap="round" />
            <motion.path {...act({ scaleY: [1, 0.4, 1.4, 0.6, 1] }, 1.2)} d="M54 25V39" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
      </motion.g>
    </svg>
  );
}
