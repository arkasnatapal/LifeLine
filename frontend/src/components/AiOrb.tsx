import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';
import { LifelineLogo } from '@/components/LifelineLogo';
import type { AiOrbPosition, AiOrbSize, AiOrbStyle } from '@/types/lifeline';

export const AI_ORB_STYLES: Array<{ id: AiOrbStyle; label: string; desc: string }> = [
  { id: 'classic', label: 'Orbit', desc: 'Glass emblem' },
  { id: 'companion', label: 'Buddy', desc: 'Blinking face' },
  { id: 'core', label: 'Pulse', desc: 'Plasma sphere' },
  { id: 'pill', label: 'Ask Pill', desc: 'Clean label' },
  { id: 'minimal', label: 'Ring', desc: 'Minimal ghost' },
];

export const AI_ORB_POSITIONS: Array<{ id: AiOrbPosition; label: string }> = [
  { id: 'bottom-right', label: 'Bottom right' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'top-right', label: 'Top right' },
  { id: 'top-left', label: 'Top left' },
];

export const AI_ORB_SIZES: Array<{ id: AiOrbSize; label: string; scaleClass: string }> = [
  { id: 'sm', label: 'Compact', scaleClass: 'scale-[0.86]' },
  { id: 'md', label: 'Default', scaleClass: 'scale-100' },
  { id: 'lg', label: 'Large', scaleClass: 'scale-[1.16]' },
];

const POSITION_CLASSES: Record<AiOrbPosition, string> = {
  'bottom-right': 'bottom-20 lg:bottom-6 right-5',
  'bottom-left': 'bottom-20 lg:bottom-6 left-5',
  'top-right': 'top-[4.75rem] right-5',
  'top-left': 'top-[4.75rem] left-5',
};

/* Blinking eyes that follow the pointer. Used by the orb and the popup (inside a 64x64 SVG). */
export function BuddyEyes({ still = false }: { still?: boolean }) {
  const ref = useRef<SVGGElement>(null);
  const calm = useReducedMotion() || still;
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const x = useSpring(lookX, { stiffness: 300, damping: 22 });
  const y = useSpring(lookY, { stiffness: 300, damping: 22 });

  useEffect(() => {
    if (calm) return;
    const follow = (e: PointerEvent) => {
      const box = ref.current?.ownerSVGElement?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const angle = Math.atan2(dy, dx);
      const reach = Math.min(Math.hypot(dx, dy) / 40, 4);
      lookX.set(Math.cos(angle) * reach);
      lookY.set(Math.sin(angle) * reach);
    };
    window.addEventListener('pointermove', follow);
    return () => window.removeEventListener('pointermove', follow);
  }, [calm, lookX, lookY]);

  return (
    <g ref={ref}>
      <motion.g style={{ x, y }}>
        {[23, 41].map((cx) => (
          <motion.ellipse key={cx} cx={cx} cy="30" rx="3.3" fill="#083344" initial={{ ry: 4.5 }}
            animate={calm ? undefined : { ry: [4.5, 4.5, 0.6, 4.5] }}
            transition={{ duration: 4.2, times: [0, 0.9, 0.95, 1], repeat: Infinity }} />
        ))}
      </motion.g>
    </g>
  );
}

export function AiOrbPreview({ style, reducedMotion = false }: { style: AiOrbStyle; reducedMotion?: boolean }) {
  if (style === 'companion') {
    return (
      <motion.div
        className="relative h-11 w-11 shrink-0"
        animate={reducedMotion ? undefined : { y: [0, -2.5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.span
          className="absolute -inset-1 rounded-full blur-md opacity-55"
          style={{ background: 'conic-gradient(rgb(var(--accent-cyan) / 0.5), rgb(var(--accent-cyan)), rgb(var(--accent-sky)), rgb(var(--accent-mint)), rgb(var(--accent-cyan) / 0.5))' }}
          animate={reducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
        <svg viewBox="0 0 64 64" className="relative h-full w-full">
          <defs>
            <linearGradient id="orb-buddy-face" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgb(var(--accent-cyan))" stopOpacity="0.65" />
              <stop offset="55%" stopColor="rgb(var(--accent-cyan))" />
              <stop offset="100%" stopColor="rgb(var(--accent-sky))" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="url(#orb-buddy-face)" stroke="#ffffffaa" strokeWidth="1.5" />
          <ellipse cx="22" cy="15" rx="10" ry="5" fill="#fff" opacity="0.55" transform="rotate(-28 22 15)" />
          <BuddyEyes still={reducedMotion} />
          <path d="M25 41q7 6 14 0" fill="none" stroke="#083344" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </motion.div>
    );
  }

  if (style === 'core') {
    return (
      <div className="relative h-11 w-11 flex items-center justify-center">
        <motion.span
          className="absolute inset-0 rounded-full opacity-75"
          style={{ background: 'conic-gradient(from 0deg, rgb(var(--accent-cyan)), rgb(var(--accent-sky)), rgb(var(--accent-mint)), rgb(var(--accent-cyan)))' }}
          animate={reducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
        />
        <span className="absolute inset-[2px] rounded-full bg-[var(--bg-main)]" />
        <motion.span
          className="relative h-7 w-7 rounded-full shadow-glow-cyan"
          style={{ background: 'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.85), rgb(var(--accent-cyan)) 48%, rgb(var(--accent-sky)) 100%)' }}
          animate={reducedMotion ? undefined : { scale: [1, 1.08, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    );
  }

  if (style === 'pill') {
    return (
      <div className="ll-bar inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cyan/40 bg-cyan/[0.12] shadow-glow-cyan max-w-full">
        <span className="relative flex h-2 w-2 shrink-0">
          {!reducedMotion && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan opacity-70" />}
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan" />
        </span>
        <span className="text-[11px] font-semibold text-cyan whitespace-nowrap">Ask AI</span>
      </div>
    );
  }

  if (style === 'minimal') {
    return (
      <div className="h-11 w-11 rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] backdrop-blur-xl flex items-center justify-center text-cyan hover:border-cyan/60 transition-colors">
        <Sparkles className="w-5 h-5" />
      </div>
    );
  }

  // 'classic' (Orbit)
  return (
    <div className="relative h-11 w-11 rounded-full ll-bar bg-gradient-to-br from-cyan/30 to-sky/10 border border-cyan/40 flex items-center justify-center shadow-glow-cyan">
      <LifelineLogo variant="mark" className="w-6 h-6 text-cyan" />
    </div>
  );
}

export function getSafeOrbPosition(requested: AiOrbPosition | undefined, layoutStyle: string | undefined): AiOrbPosition {
  const pos: AiOrbPosition = requested ?? 'bottom-right';
  const hasSidebar = layoutStyle === 'sidebar' || layoutStyle === 'rail' || !layoutStyle;
  if (!hasSidebar) return pos;
  if (pos === 'bottom-left') return 'bottom-right';
  if (pos === 'top-left') return 'top-right';
  return pos;
}

export function AiOrb() {
  const { state, activeRoute, setActiveRoute } = useLifeline();
  const ringRef = useRef<HTMLDivElement>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  const style: AiOrbStyle = state.preferences.aiOrbStyle ?? 'classic';
  const position = getSafeOrbPosition(state.preferences.aiOrbPosition, state.preferences.layoutStyle);
  const size: AiOrbSize = state.preferences.aiOrbSize ?? 'md';
  const connectPopup = state.preferences.aiOrbConnectPopup ?? true;
  const sizeClass = AI_ORB_SIZES.find((s) => s.id === size)?.scaleClass ?? 'scale-100';

  useEffect(() => {
    const onPopupState = (e: Event) => {
      const detail = (e as CustomEvent<{ open: boolean }>).detail;
      setPopupOpen(Boolean(detail?.open));
    };
    window.addEventListener('lifeline:brain-popup-state', onPopupState);
    return () => window.removeEventListener('lifeline:brain-popup-state', onPopupState);
  }, []);

  useEffect(() => {
    if (!ringRef.current || state.preferences.reducedMotion || style !== 'classic') return;
    const tween = gsap.to(ringRef.current, { scale: 1.18, opacity: 0.55, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    return () => {
      tween.kill();
    };
  }, [state.preferences.reducedMotion, style]);

  // When Buddy is connected and the popup is open, the Buddy flies smoothly into the popup slot.
  const dockedInPopup = style === 'companion' && connectPopup && popupOpen;

  if (!state.preferences.aiOrbVisible || activeRoute === 'companion' || dockedInPopup) {
    return null;
  }

  return (
    <button
      onClick={() => setActiveRoute('companion')}
      title="Open LIFELINE AI Companion"
      aria-label="Open LIFELINE AI Companion"
      className={`fixed z-30 group ${POSITION_CLASSES[position]}`}
    >
      <motion.div
        layoutId={style === 'companion' && connectPopup ? 'lifeline-buddy-avatar' : undefined}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className={`relative flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${sizeClass}`}
      >
        {style === 'classic' && (
          <div ref={ringRef} className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-cyan/40 to-sky/40 blur-md opacity-35" />
        )}
        {connectPopup && !state.preferences.reducedMotion && (
          <motion.span
            aria-hidden="true"
            className="absolute -inset-1 rounded-full border border-cyan/35 pointer-events-none"
            animate={{ scale: [1, 1.32], opacity: [0.55, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <AiOrbPreview style={style} reducedMotion={state.preferences.reducedMotion} />
      </motion.div>
    </button>
  );
}
