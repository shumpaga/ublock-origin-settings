// Usage: node scripts/build.mjs
// Builds backup/my-ublock-backup.txt from the files in config/. The result is
// a uBlock Origin backup file: Dashboard > Settings > "Restore from file...".
// If a personal/ folder exists (git-ignored, see personal.example/), its rules
// and filters are added and written to personal/my-ublock-backup.local.txt.
//
// Backup format: uBlock Origin source, src/js/messaging.js, backupUserData()
// and restoreUserData() (read at commit 97914bd, version 1.77.5.8).
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const lines = text => text.split(/\r?\n/).map(l => l.trim());
const noHash = text => lines(text).filter(l => l !== '' && !l.startsWith('#'));
const isSwitch = l => /^[a-z-]+:\s/.test(l);

export function buildBackup({ personal = false } = {}) {
  const settings = JSON.parse(read('config', 'settings.json'));
  let rules = noHash(read('config', 'my-rules.txt'));
  // "My filters" keeps its own comments (lines starting with "!").
  let filters = lines(read('config', 'my-filters.txt'));
  while (filters.length && filters.at(-1) === '') { filters.pop(); }
  if (personal) {
    const p = name => existsSync(join(ROOT, 'personal', name)) ? read('personal', name) : '';
    rules = rules.concat(noHash(p('my-rules.txt')));
    const extra = lines(p('my-filters.txt'));
    while (extra.length && extra.at(-1) === '') { extra.pop(); }
    if (extra.length) { filters = filters.concat('', extra); }
  }
  const dup = rules.find((l, i) => rules.indexOf(l) !== i);
  if (dup) { throw new Error(`duplicate line in my-rules.txt: ${dup}`); }
  const lists = noHash(read('config', 'filter-lists.txt'));
  const imported = lists.filter(l => /^https?:\/\//.test(l)).sort();
  return {
    timeStamp: settings.timeStamp,
    version: settings.version,
    userSettings: {
      ...settings.userSettings,
      externalLists: imported.join('\n'),
      importedLists: imported,
    },
    selectedFilterLists: lists,
    hiddenSettings: settings.hiddenSettings,
    whitelist: noHash(read('config', 'trusted-sites.txt')),
    dynamicFilteringString: rules.filter(l => !isSwitch(l)).join('\n'),
    urlFilteringString: '',
    hostnameSwitchesString: rules.filter(isSwitch).join('\n'),
    userFilters: filters,
  };
}

export const serialize = backup => JSON.stringify(backup, null, 2) + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(ROOT, 'backup'), { recursive: true });
  writeFileSync(join(ROOT, 'backup', 'my-ublock-backup.txt'), serialize(buildBackup()));
  console.log('written: backup/my-ublock-backup.txt');
  if (existsSync(join(ROOT, 'personal'))) {
    writeFileSync(join(ROOT, 'personal', 'my-ublock-backup.local.txt'), serialize(buildBackup({ personal: true })));
    console.log('written: personal/my-ublock-backup.local.txt (private, git-ignored)');
  }
}
