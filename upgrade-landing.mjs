// Usage: node upgrade-landing.mjs path/to/LandingPage.tsx
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
let s = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
if (s.includes('StoryScenes')) { console.log('Already upgraded.'); process.exit(); }
writeFileSync(file + '.bak', s);
const missed = [];
const sub = (a, b) => { if (typeof a === 'string' ? !s.includes(a) : !s.match(a)) missed.push(String(a)); else s = s.replaceAll(a, () => b); };

sub("import { useLifeline } from '@/store/LifelineContext';", "import { useLifeline } from '@/store/LifelineContext';\nimport { Heartbeat, NoiseToCalm } from './StoryScenes';");
sub('  KeyRound,\n  Layers,\n', '');
sub(/\n  'GMAIL OTP',[\s\S]*?'PGVECTOR MEMORY',/g, '');
sub('overflow-x-hidden relative', 'overflow-x-clip relative');
sub(/      \{\/\* =+ CHAPTER 01/g, '      <NoiseToCalm />\n\n      {/* ================ CHAPTER 01');
sub(/      \{\/\* =+ CHAPTER 06/g, '      <Heartbeat />\n\n      {/* ================ CHAPTER 06');

// Hero
sub('THE NEXT-GENERATION PERSONAL LIFE OPERATING SYSTEM', 'One place for your whole day');
sub('One breathtaking command center connecting', 'One calm space connecting');
sub('Sign In with Gmail OTP', 'I already have an account');
sub(/          <div className="hero-reveal flex flex-wrap[\s\S]*?\n          <\/div>\n/g, '');
sub('lifeline.os / live command view', 'Your day at a glance');
sub('LIVE SYNC', 'SAMPLE');

// Plain words everywhere
sub('RPE recovery tracking', 'recovery tracking');
sub('Deterministic cross-domain charts that never fabricate', 'Charts across your whole life that never invent');
sub("'Avg RPE'", "'Effort'");
sub("'REAL-TIME SYNTHESIS'", "'RIGHT NOW'");
sub("'Memory Mode', v: 'Transparent'", "'Memory', v: 'You decide'");
sub('13 modules sharing deterministic analytics & timeline context.', 'Everything shares one timeline.');
sub('One calm, intelligent ecosystem', 'One calm place');
sub(/Chapter 0\d — /g, '');
sub('Explore inside the OS.', 'Take a look inside.');
sub('13 Unified Workspaces', 'Ten spaces, one life');
sub('>Ecosystem<', '>Connections<');
sub('>Security</a>', '>Privacy</a>');

// Privacy section
sub('Trust &amp; Architecture', 'Trust');
sub('Startup-grade security from day one.', 'Your life is yours.');
sub(/Engineered on multi-schema[^\n]*MFA\./g, 'Private by default, honest about what it knows, and always your call.');
sub("title: 'Fake & Disposable Blocking'", "title: 'A journal that stays closed'");
sub("desc: 'Blocks temporary domains and catches typos before an OTP is ever dispatched.'", "desc: 'The AI can’t read your entries unless you allow it.'");
sub("title: 'Turnstile + Gmail OTP'", "title: 'Memory you approve'");
sub("desc: 'Official Cloudflare bot check paired with 6-digit Gmail OTP verification and rate limiting.'", "desc: 'The companion only remembers what you confirm.'");
sub('icon: KeyRound,', 'icon: CheckCircle2,');
sub("title: 'Optional TOTP MFA'", "title: 'No made-up numbers'");
sub("desc: 'Off by default for frictionless onboarding. Enable authenticator-app MFA with backup codes anytime.'", "desc: 'A day you didn’t log stays blank, never zero.'");

// Closing and footer
sub('Create your account with verified Gmail OTP authentication in under a minute.', 'Tonight can be the first day that makes sense.');
sub(/A next-generation personal life intelligence system\.[^\n]*/g, 'One calm place for study, health, habits and reflection.');
sub('13 Workspaces', 'Everything inside');
sub('Connected Reasoning', 'How it connects');
sub('Security &amp; RLS', 'Privacy');
sub('LIFELINE OS', 'LIFELINE');
sub('Voice output &amp; MFA disabled by default · Privacy first', 'Privacy first');

writeFileSync(file, s);
console.log(missed.length ? 'Done, but these were not found:\n' + missed.join('\n') : 'Done. Backup saved as ' + file + '.bak');