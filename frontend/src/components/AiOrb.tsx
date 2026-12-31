import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';
import { useLifeline } from '@/store/LifelineContext';

export function AiOrb() {
  const { state, activeRoute, setActiveRoute } = useLifeline();
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ringRef.current || state.preferences.reducedMotion) return;
    const tween = gsap.to(ringRef.current, {
      scale: 1.18,
      opacity: 0.55,
      duration: 2.6,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [state.preferences.reducedMotion]);

  if (!state.preferences.aiOrbVisible || activeRoute === 'companion') {
    return null;
  }

  return (
    <button
      onClick={() => setActiveRoute('companion')}
      title="Open LIFELINE AI Companion"
      aria-label="Open LIFELINE AI Companion"
      className="fixed bottom-20 lg:bottom-6 right-5 z-30 group"
    >
      <div className="relative h-14 w-14 flex items-center justify-center">
        <div
          ref={ringRef}
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan/40 to-violet/40 blur-md opacity-35"
        />
        <div className="animate-slow-orbit absolute inset-0.5 rounded-full border border-dashed border-cyan/40 pointer-events-none" />
        <div className="relative h-11 w-11 rounded-full bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] flex items-center justify-center shadow-glow-cyan group-hover:scale-110 transition-transform">
          <Sparkles className="w-4 h-4 text-cyan" />
        </div>
      </div>
    </button>
  );
}
