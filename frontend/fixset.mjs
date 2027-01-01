// Usage: node organise-settings.mjs path/to/SettingsPage.tsx
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const original = readFileSync(file, 'utf8');
let s = original.replace(/\r\n/g, '\n');
if (s.includes('st-item')) { console.log('Already organised.'); process.exit(); }
const need = (i, what) => { if (i < 0) { console.error('Could not find ' + what + '. Nothing was changed.'); process.exit(1); } return i; };
const swap = (a, b) => { need(s.indexOf(a), a); s = s.replace(a, () => b); };

swap("import { PageHero } from '@/components/VibeHero';", "import { PageHero } from '@/components/VibeHero';\nimport '@/components/settings.css';");
swap('"mx-auto w-full max-w-5xl space-y-6"', '"st w-full space-y-6"');

// 1. Side menu with a short description for each group
swap('const TIMEZONES = [', `const TAB_HINTS: Record<SettingsTab, string> = {
  general: 'Profile, region and basics',
  personalization: 'Theme, layout and background',
  targets: 'Daily goals and companion',
  voice: 'Voices and speech',
  security: 'Sign-in and devices',
  data: 'Backup and account',
};

const TIMEZONES = [`);
swap("label: 'Targets & AI'", "label: 'Goals & AI'");
const navStart = need(s.indexOf('      {/* Category Tabs */}'), 'the category tabs');
const navEnd = need(s.indexOf('      <motion.div\n        key={tab}', navStart), 'the tab content');
s = s.slice(0, navStart) + `      <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav aria-label="Settings categories" className="flex min-w-0 gap-1 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible">
        {SETTINGS_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" onClick={() => setTab(item.id)} aria-current={tab === item.id ? 'page' : undefined} className="st-item">
              <Icon className="h-4 w-4 shrink-0" />
              <span>
                <span className="block whitespace-nowrap text-sm font-semibold">{t.settingsTabs[item.id] ?? item.label}</span>
                <span className="hidden text-xs text-[var(--text-muted)] lg:block">{TAB_HINTS[item.id]}</span>
              </span>
            </button>
          );
        })}
      </nav>

` + s.slice(navEnd);
swap('        key={tab}\n', '        key={tab}\n        className="min-w-0"\n');
const close = need(s.lastIndexOf('</motion.div>'), 'the end of the tab content') + '</motion.div>'.length;
s = s.slice(0, close) + '\n      </div>' + s.slice(close);

// 2. AI permissions belong with the other AI settings
const a = need(s.indexOf('            {/* AI Context Permissions */}'), 'AI permissions');
const b = need(s.indexOf('</section>\n', a), 'the end of AI permissions') + '</section>\n'.length;
const block = s.slice(a, b);
s = s.slice(0, a) + s.slice(b);
const voice = need(s.indexOf('{/* ── TAB 4'), 'the voice tab');
const end = need(s.lastIndexOf('          </div>\n        )}', voice), 'the end of the goals tab');
s = s.slice(0, end) + block + s.slice(end);

writeFileSync(file + '.bak', original);
writeFileSync(file, original.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
console.log('Done. Backup saved as ' + file + '.bak');
