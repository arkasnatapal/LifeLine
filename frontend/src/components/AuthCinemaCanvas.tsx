import { motion, AnimatePresence } from 'framer-motion';
import evening from '@/img/story-evening.jpg';
import night from '@/img/story-night.jpg';

const EASE = [0.76, 0, 0.24, 1] as const;

interface AuthCinemaCanvasProps {
  mode: 'login' | 'signup';
  step?: 'credentials' | 'otp' | 'mfa';
  onSwitchMode?: (target: 'login' | 'signup') => void;
}

/**
 * Clean, minimal atmospheric lighting panel shared between Sign In and Sign Up.
 * Shifts ambient light and editorial typography smoothly as the panoramic stage slides.
 */
export function AuthCinemaCanvas({ mode }: AuthCinemaCanvasProps) {
  const isSignup = mode === 'signup';

  return (
    <div className="relative h-full w-full overflow-hidden flex items-center justify-center bg-[#030408] select-none px-10 lg:px-14">
      {/* Soft cross-fading photography wash */}
      <motion.img
        src={evening}
        alt=""
        animate={{ opacity: isSignup ? 0.08 : 0.26, scale: isSignup ? 1.08 : 1.0 }}
        transition={{ duration: 1.05, ease: EASE }}
        className="absolute inset-0 h-full w-full object-cover pointer-events-none"
      />
      <motion.img
        src={night}
        alt=""
        animate={{ opacity: isSignup ? 0.28 : 0.04, scale: isSignup ? 1.0 : 1.08 }}
        transition={{ duration: 1.05, ease: EASE }}
        className="absolute inset-0 h-full w-full object-cover pointer-events-none"
      />

      {/* Deep vignette scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/85 pointer-events-none"
      />

      {/* Cinematic ambient lighting pools */}
      <motion.div
        aria-hidden="true"
        animate={{
          x: isSignup ? '-18%' : '18%',
          y: isSignup ? '-12%' : '10%',
          backgroundColor: isSignup ? 'rgba(56, 189, 248, 0.28)' : 'rgba(0, 240, 255, 0.22)',
        }}
        transition={{ duration: 1.1, ease: EASE }}
        className="absolute top-1/4 left-1/2 -translate-x-1/2 h-[420px] w-[420px] rounded-full blur-[130px] pointer-events-none"
      />
      <motion.div
        aria-hidden="true"
        animate={{
          x: isSignup ? '20%' : '-20%',
          y: isSignup ? '14%' : '-10%',
          backgroundColor: isSignup ? 'rgba(0, 240, 255, 0.18)' : 'rgba(14, 165, 233, 0.24)',
        }}
        transition={{ duration: 1.1, ease: EASE }}
        className="absolute bottom-1/4 left-1/2 -translate-x-1/2 h-[380px] w-[380px] rounded-full blur-[140px] pointer-events-none"
      />

      {/* Soft rim highlight */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(255,255,255,0.04), transparent 72%)',
        }}
      />

      {/* Clean editorial typography */}
      <div className="relative z-10 max-w-md w-full text-left">
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <div className="h-px w-12 bg-gradient-to-r from-cyan-300 to-sky-500 opacity-80" />
            <h2 className="font-hero font-extrabold text-[clamp(2.25rem,3.8vw,3.5rem)] leading-[1.03] tracking-tight text-white">
              {isSignup ? (
                <>
                  Begin your <br />
                  <span className="font-editorial text-[1.12em]">next chapter.</span>
                </>
              ) : (
                <>
                  Your whole life, <br />
                  <span className="font-editorial text-[1.12em]">finally in sync.</span>
                </>
              )}
            </h2>
            <p className="text-sm md:text-base text-white/65 leading-relaxed max-w-sm">
              {isSignup
                ? 'One calm space for study, health, habits and reflection — built around how your days actually go.'
                : 'Pick up right where you left off. Your timeline, goals and notes are waiting.'}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Subtle edge seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#05060c] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#05060c] to-transparent"
      />
    </div>
  );
}
