import type { VoiceProfileId } from '@/lib/voices';

export function VoiceAvatarSvg({ id, className = 'h-12 w-12' }: { id: VoiceProfileId; className?: string }) {
  const accent = 'rgb(var(--accent-cyan))';
  const accentSoft = 'rgb(var(--accent-cyan) / 0.16)';
  const accentSky = 'rgb(var(--accent-sky))';

  // Two distinct female & two distinct male custom SVG avatars
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={accentSoft} stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />

      {id === 'aria' && (
        <>
          {/* Flowing long hair silhouette (Woman 1 — Warm & calm) */}
          <path
            d="M18 32C18 20 24 14 32 14C40 14 46 20 46 32V42C46 44 43 45 41 44V34C41 28 38 23 32 23C26 23 23 28 23 34V44C21 45 18 44 18 42V32Z"
            fill={accent}
            fillOpacity="0.35"
          />
          <circle cx="32" cy="29" r="9.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
          <path d="M27.5 31.5C29 33.5 35 33.5 36.5 31.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 52C21.5 45 26 42 32 42C38 42 42.5 45 45 52" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          {/* Gentle sound wave */}
          <path d="M51 26C53 29 53 35 51 38" stroke={accentSky} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {id === 'maya' && (
        <>
          {/* Bob / ponytail silhouette (Woman 2 — Bright & clear) */}
          <circle cx="46" cy="20" r="6" fill={accentSky} fillOpacity="0.45" stroke={accentSky} strokeWidth="1.5" />
          <path d="M21 28C21 19 26 15 32 15C38 15 43 19 43 28L41 34H23L21 28Z" fill={accent} fillOpacity="0.4" />
          <circle cx="32" cy="29" r="9.2" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
          <path d="M23 25C27 21 37 21 41 25" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M28 31.5C29.5 33.8 34.5 33.8 36 31.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M20 52C22.5 44.5 26.5 42 32 42C37.5 42 41.5 44.5 44 52" fill={accentSky} fillOpacity="0.25" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          {/* Crisp bright spark */}
          <path d="M13 18L14.5 21.5L18 23L14.5 24.5L13 28L11.5 24.5L8 23L11.5 21.5Z" fill={accent} />
        </>
      )}

      {id === 'orion' && (
        <>
          {/* Structured short hair + subtle beard (Man 1 — Deep & steady) */}
          <path d="M22 25C22 18.5 26.2 14.5 32 14.5C37.8 14.5 42 18.5 42 25L41 28H23L22 25Z" fill={accent} fillOpacity="0.48" />
          <circle cx="32" cy="29" r="9.5" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
          <path d="M24 31.5C24.8 36.2 28 38.8 32 38.8C36 38.8 39.2 36.2 40 31.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M17.5 52C20 44.5 25.2 41.5 32 41.5C38.8 41.5 44 44.5 46.5 52" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
          {/* Deep bass wave bars */}
          <path d="M12 27V37M52 24V40" stroke={accentSky} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {id === 'leo' && (
        <>
          {/* Modern swept hair (Man 2 — Friendly & crisp) */}
          <path d="M21 26C21 17.5 27 13.5 34.5 14.5C39.5 15.2 43 18.8 43 25L41.5 27C37 22.5 27.5 22 22.5 27L21 26Z" fill={accentSky} fillOpacity="0.52" />
          <circle cx="32" cy="29" r="9.2" fill="var(--bg-surface)" stroke={accent} strokeWidth="2" />
          <path d="M28 31.5C29.5 33.6 34.5 33.6 36 31.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18.5 52C21 45 25.8 42 32 42C38.2 42 43 45 45.5 52" fill={accentSky} fillOpacity="0.28" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          {/* Crisp equalizer bars */}
          <path d="M50 28V36M54 25V39" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
