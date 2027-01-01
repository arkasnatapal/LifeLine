// Usage (from your project root): node fix-settings-layout-v3.mjs src/pages/SettingsPage.tsx
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2] ?? 'src/pages/SettingsPage.tsx';
const original = readFileSync(file, 'utf8');
let s = original.replace(/\r\n/g, '\n');
const missing = [];

function swap(find, put, times = 1) {
  const found = s.split(find).length - 1;
  if (found !== times) missing.push(`${find} (expected ${times}, found ${found})`);
  s = s.split(find).join(put);
}

// Centre the page
swap('"w-full max-w-5xl space-y-6"', '"mx-auto w-full max-w-5xl space-y-6"');

// Card pairs: equal heights, side by side only when there is room
swap('"grid grid-cols-1 lg:grid-cols-2 gap-5 items-start"', '"grid grid-cols-1 xl:grid-cols-2 gap-5"', 4);
swap('"grid grid-cols-1 md:grid-cols-2 gap-5 items-start"', '"grid grid-cols-1 md:grid-cols-2 gap-5"');

// Uncrowd the rows
swap('"grid grid-cols-2 lg:grid-cols-4 gap-2.5"', '"grid grid-cols-2 xl:grid-cols-4 gap-2.5"');
swap('"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"', '"grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"', 2);
swap('"grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5"', '"grid grid-cols-2 sm:grid-cols-4 gap-2.5"');
swap('"grid grid-cols-3 gap-2.5"', '"grid grid-cols-1 sm:grid-cols-3 gap-2.5"');

// Voice uses the same width as every other tab
swap(' max-w-2xl space-y-2"', ' space-y-2"');

// AI permissions in two columns
swap('{consentLabels.map((item) => (', '<div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">\n              {consentLabels.map((item) => (');
const before = s;
s = s.replace(/(updateConsent\(item\.key, v\)\}\s*\/>\s*\)\)\})/, '$1\n              </div>');
if (s === before) missing.push('end of the permissions list');

if (missing.length) {
  console.error('Nothing was changed. These spots did not match:\n- ' + missing.join('\n- '));
  process.exit(1);
}
writeFileSync(`${file}.bak3`, original);
writeFileSync(file, original.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
console.log(`Updated ${file} (backup saved as ${file}.bak3)`);
