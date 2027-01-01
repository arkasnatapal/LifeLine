import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useLifeline } from '@/store/LifelineContext';
import { LifelineLogo } from '@/components/LifelineLogo';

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
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan/40 to-sky/40 blur-md opacity-35"
        />
        <div className="relative h-11 w-11 rounded-full ll-bar bg-gradient-to-br from-cyan/30 to-sky/10 border border-cyan/40 flex items-center justify-center shadow-glow-cyan group-hover:scale-110 transition-transform">
          <LifelineLogo variant="mark" className="w-6 h-6 text-cyan" />
        </div>
      </div>
    </button>
  );
}
