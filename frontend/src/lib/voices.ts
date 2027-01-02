export type VoiceProfileId = 'aria' | 'maya' | 'orion' | 'leo';

export interface VoiceProfile {
  id: VoiceProfileId;
  name: string;
  gender: 'female' | 'male';
  style: string;
  pitch: number;
  rateMultiplier: number;
  hints: string[];
}

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'aria',
    name: 'Aria',
    gender: 'female',
    style: 'Warm & calm',
    pitch: 1.06,
    rateMultiplier: 0.96,
    hints: ['aria', 'samantha', 'zira', 'karen', 'moira', 'google uk english female', 'female', 'kyoko', 'haruka', 'lekha', 'monica', 'amelie'],
  },
  {
    id: 'maya',
    name: 'Maya',
    gender: 'female',
    style: 'Bright & clear',
    pitch: 1.2,
    rateMultiplier: 1.04,
    hints: ['jenny', 'victoria', 'susan', 'fiona', 'tessa', 'google us english', 'nanami', 'paulina', 'julie', 'swara'],
  },
  {
    id: 'orion',
    name: 'Orion',
    gender: 'male',
    style: 'Deep & steady',
    pitch: 0.84,
    rateMultiplier: 0.94,
    hints: ['daniel', 'david', 'rishi', 'oliver', 'george', 'google uk english male', 'male', 'keita', 'oto', 'madhur'],
  },
  {
    id: 'leo',
    name: 'Leo',
    gender: 'male',
    style: 'Friendly & crisp',
    pitch: 0.98,
    rateMultiplier: 1.02,
    hints: ['guy', 'alex', 'mark', 'aaron', 'fred', 'tom', 'jorge', 'thomas', 'otoya', 'prabhat'],
  },
];

export function getVoiceProfile(id?: string): VoiceProfile {
  return VOICE_PROFILES.find((v) => v.id === id) ?? VOICE_PROFILES[0];
}

const FEMALE_MARKERS = [
  'female', 'aria', 'zira', 'hazel', 'samantha', 'karen', 'moira', 'jenny', 'victoria',
  'susan', 'fiona', 'tessa', 'kyoko', 'haruka', 'nanami', 'lekha', 'swara', 'monica',
  'paulina', 'amelie', 'julie', 'heera', 'sonia', 'libby', 'michelle', 'ava', 'emma',
  'allison', 'serena', 'veena', 'google uk english female',
];

const MALE_MARKERS = [
  'male', 'david', 'mark', 'daniel', 'rishi', 'oliver', 'george', 'guy', 'alex',
  'aaron', 'fred', 'tom', 'jorge', 'thomas', 'otoya', 'keita', 'oto', 'madhur',
  'prabhat', 'ryan', 'christopher', 'eric', 'andrew', 'brian', 'ravi',
  'google uk english male',
];

export function pickSpeechVoice(
  profile: VoiceProfile,
  langCode: string,
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;
  const langPrefix = langCode.split('-')[0].toLowerCase();
  const sameLang = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = sameLang.length ? sameLang : voices;

  // 1. Exact profile hints first
  for (const hint of profile.hints) {
    const found = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (found) return found;
  }

  // 2. Match by gender markers so female never falls back to a male voice (or vice versa)
  const wantMarkers = profile.gender === 'female' ? FEMALE_MARKERS : MALE_MARKERS;
  const avoidMarkers = profile.gender === 'female' ? MALE_MARKERS : FEMALE_MARKERS;

  const genderMatches = pool.filter((v) => {
    const n = v.name.toLowerCase();
    return wantMarkers.some((m) => n.includes(m)) && !avoidMarkers.some((m) => n.includes(m));
  });
  if (genderMatches.length) {
    const idx = profile.id === 'maya' || profile.id === 'leo' ? 1 : 0;
    return genderMatches[idx % genderMatches.length];
  }

  // 3. Avoid obvious opposite-gender voice if possible
  const neutral = pool.filter((v) => !avoidMarkers.some((m) => v.name.toLowerCase().includes(m)));
  const finalPool = neutral.length ? neutral : pool;
  const idx = VOICE_PROFILES.findIndex((p) => p.id === profile.id);
  return finalPool[idx % finalPool.length];
}
