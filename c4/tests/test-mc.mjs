// test-mc.mjs -- make test-mc (README.md here): script.mjs's keys to gcc's mc
// under a pty (hostmc.py) and to C4IX's /bin/mc in each of C4IX's terminals,
// whose screens must be gcc's at each step:
//   page      the page's console: C4IX on libjs, its output through
//             src/c4bb/web/panels.js's Terminal; here its colours too
//   desktop   the desktop's Terminal (textgrid.c): mc from the Go menu's
//             Accessories > File Manager (mc), then the steps, the window made
//             smaller at the end
//   c4pc      the c4pc console: c4pc-host's vterm.h (--vt-live), with the MMU,
//             as the PC's GRUB entries start C4IX
//   c4pc64    the same on the 64-bit system
// gcc's output is drawn by panels.js's Terminal at each step, at the size the
// terminal has. The steps run without the subshell (mc -u), which gcc's mc
// cannot have with the host's sh; what it does on C4IX is tested after them.
//
//   node ports/mc/c4/tests/test-mc.mjs [page] [desktop] [c4pc] [c4pc64]   (from c4's root)

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, mkdtempSync, openSync, closeSync, statSync, copyFileSync, renameSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMachine, boot } from '../../../../libjs/boot.js';
import { STOP } from '../../../../libjs/c4m.js';
import { GuiDevice, CMD } from '../../../../libjs/gui-device.js';
import { typeBytes } from '../../../../libjs/keys.js';
import { requireSlot } from '../../../../libjs/hostlock.mjs';
import { Terminal } from '../../../../src/c4bb/web/panels.js';
import { steps, QUIT, FILE, K } from './script.mjs';

requireSlot('test-mc');
const C4 = fileURLToPath(new URL('../../../../', import.meta.url));
const HERE = fileURLToPath(new URL('.', import.meta.url));
const IMAGES = join(C4, 'src/c4bb/images');
const T = join(C4, '.mc/t');
rmSync(T, { recursive: true, force: true });
mkdirSync(T, { recursive: true });
const only = process.argv.slice(2);
const want = name => !only.length || only.includes(name);
// the desktop's Terminal made 10 columns narrower and 5 rows shorter, before :q
const RESIZE = { dc: -10, dr: -5 };
const TERMINFO = join(C4, '.ncurses/terminfo');
const PROMPT = /c4ix(@c4ix)?:\S*\$ ?$/;
const ARGS = ['-u', 'w/a', 'w/b'];
// the home directory, by one name on the host and on C4IX: mc shows it
const HOME = mkdtempSync('/tmp/mct');
process.on('exit', () => { for (const d of [HOME, join(T, 'disk'), join(T, 'disk64')]) rmSync(d, { recursive: true, force: true }); });
// What a screen has that is not mc's doing: the dates of files the steps make, a
// directory's size (4096 on the host, 0 here), and the prompt mc draws before its
// command line ($ or #, or the shell's own)
const plain = rows => rows && rows.map(l => l
  .replace(/\b[A-Z][a-z]{2} [ \d]\d (\d\d:\d\d| \d{4})/g, 'Mmm dd hh:mm')
  .replace(/([ \u2500-\u257f])([a-z]{1,2})(?= [ \d]\d (\d\d:\d\d| \d{4})\u2502)/g, (m, a, n) => a + ' '.repeat(n.length))   // (what a dialog leaves of one:
  .replace(/(\d+ )?(\d\d:\d\d| 20\d\d)(?=\u2502)/g, m => ' '.repeat(m.length - 5) + 'hh:mm')          // its month's letters, its day)
  .replace(/(\u2502[ 0-9:]{0,2}[0-9:])\u2502$/, m => ' '.repeat(m.length - 1) + '\u2502')
  .replace(/([\u2502|][\/~][^\u2502|]*[\u2502|])( *\d+)(?=[\u2502|])/g, (m, a, n) => a + ' '.repeat(n.length))
  .replace(/^\S*[$#](?= |$)/, '$$').trimEnd());
// ... and the desktop's, which draws the frames' lines itself, not as text
// (test-ncurses has them): both without them
const unframed = rows => rows && rows.map(l => l
  .replace(/[\u2500-\u257f]/g, ' ')
  .replace(/\b[A-Z][a-z]{2} [ \d]\d (\d\d:\d\d| \d{4})/g, 'Mmm dd hh:mm')
  .replace(/( [\/~](?:\S| (?=\S))* +)(\d+)(?= +Mmm)/g, (m, a, n) => a + ' '.repeat(n.length))
  .replace(/^\S*[$#](?= |$)/, '$$')
  .replace(/((?<!C-x) [a-z]{1,2}(?= {1,2}\d))?( +\d{1,2})? +([\d:]{1,5}|hh:mm) *$/, '').trimEnd());              // (one date's end: a month's letters, a day, a time)

let fails = 0;
const check = (cond, what, extra = '') => {
  console.log(`test-mc: ${what} ${cond ? 'OK' : 'FAILED'}${!cond && extra ? '\n  ' + String(extra).slice(-1500).replace(/\n/g, '\n  ') : ''}`);
  if (!cond) fails++;
  return cond;
};
const nap = new Int32Array(new SharedArrayBuffer(4));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const crc32 = b => {
  let c = -1;
  for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return ((c ^ -1) >>> 0).toString(16).padStart(8, '0');
};

// a Terminal's cells, each its colours (panels.js's style),
// from the top of the screen; blanks at a row's end in no colour are not there
function cells(term) {
  const h = term.home(), out = [];
  for (let r = h; r < h + term.rows; r++) {
    const row = (term.lines[r] || []).map(c => [c.ch, c.style || '']);
    while (row.length && row[row.length - 1][0] === ' ' && !row[row.length - 1][1]) row.pop();
    out.push(row.map(c => c[1]));
  }
  return out;
}
const sameCells = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const diffCells = (w, g) => {
  for (let i = 0; i < w.length; i++) for (let k = 0; k < Math.max(w[i].length, g[i].length); k++)
    if (w[i][k] !== g[i][k]) return `row ${i}, column ${k}: want ${JSON.stringify(w[i][k])}, got ${JSON.stringify(g[i][k])}`;
  return '';
};

// ---- gcc's mc, the reference: its screen after each step, as panels.js's Terminal
// draws it at the size the terminal had, and the file it wrote (its last step
// Esc 0, so that it ends)
function reference(name, rows, cols, list) {
  const dir = HOME;
  rmSync(dir, { recursive: true, force: true });
  execFileSync('python3', ['-I', join(HERE, 'mkhome.py'), dir, join(T, 'mchome.tgz')], { stdio: 'inherit' });
  writeFileSync(join(T, `${name}.steps.json`), JSON.stringify(list));
  execFileSync('python3', ['-I', join(HERE, 'hostmc.py'), join(C4, '.mc/host/mc'), dir, String(rows), String(cols),
    join(T, `${name}.steps.json`), join(T, `${name}.host.json`), ...ARGS], { stdio: 'inherit', timeout: 300000, env: { ...process.env, TERMINFO } });
  const run = JSON.parse(readFileSync(join(T, `${name}.host.json`), 'utf8'));
  // a screen at each mark: the terminal's size from the size steps before it
  const screens = [], styles = [];
  let r = rows, c = cols, term = new Terminal(null, r, c), fed = 0;
  for (; fed < run.start; fed++) term.write(run.out.charCodeAt(fed));
  term.flush();
  const start = plain(term.screenText().split('\n').slice(0, r));
  list.forEach((s, i) => {
    if (s.size) {
      // a new grid: what mc draws after SIGWINCH is all of it
      [r, c] = s.size;
      term = new Terminal(null, r, c);
    }
    for (; fed < run.marks[i]; fed++) term.write(run.out.charCodeAt(fed));
    term.flush();
    screens.push(plain(term.screenText().split('\n').slice(0, r)));
    styles.push(cells(term));
  });
  let file = null;
  try { file = readFileSync(join(dir, FILE)); } catch {}
  return { start, screens, styles, file, run };
}
const show = (rows, title) => `${title}:\n` + rows.map((l, i) => `${String(i).padStart(2)}|${l}`).join('\n');
const sameRows = (a, b) => a && b && a.length === b.length && a.every((l, i) => l === b[i]);
const diff = (w, g) => {
  if (!g) return 'no screen';
  const out = [];
  for (let i = 0; i < Math.max(w.length, g.length); i++) if (w[i] !== g[i]) out.push(`row ${i}\n    want ${JSON.stringify(w[i])}\n    got  ${JSON.stringify(g[i])}`);
  return out.slice(0, 8).join('\n');
};

// ---- one terminal's run. io: { type(keys), screen() -> rows, wait(cond, ms) -> bool (async),
// resize() }
async function drive(name, io, ref, list) {
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (s.size) await io.resize(s.size); else io.type(s.keys);
    // (what a command wrote is under what the shell's screen had, gcc's on a blank one)
    const last = rows => rows && rows.filter(l => l).slice(s.tail ? -ref.screens[i].filter(l => l).length : 0);
    const same = s.tail ? () => sameRows(last(io.plain(ref.screens[i])), last(io.plain(io.screen()))) : () => sameRows(io.plain(ref.screens[i]), io.plain(io.screen()));
    const ok = await io.wait(same, s.ms || 120000);
    writeFileSync(join(T, `${name}-${i}.got`), (io.plain(io.screen()) || []).join('\n') + '\n');
    writeFileSync(join(T, `${name}-${i}.want`), ref.screens[i].join('\n') + '\n');
    if (!check(ok, `${name}: ${s.what || 'resized to ' + s.size}, the screen is gcc's`, diff(io.plain(ref.screens[i]), io.plain(io.screen())))) return false;
    if (s.styles && io.cells) {
      const same = await io.wait(() => sameCells(ref.styles[i], io.cells()), 20000);
      check(same, `${name}: ${s.what}, its colours gcc's`, diffCells(ref.styles[i], io.cells()));
    }
  }
  return true;
}

// The shell's screen before mc and after: the line mc was typed on and those above
// it as they were, what was run from mc's command line under it, a prompt at the
// end, and nothing of mc's own. A console that does not echo what is typed (the
// page's, which the page echoes) has the prompt alone there.
function restored(before, after, cmd) {
  const rows = after.filter(l => l);
  if (!PROMPT.test(rows[rows.length - 1] || '')) return 'no prompt at the end';
  const left = rows.filter(l => /10Quit|[\u2500-\u257f]/.test(l));
  if (left.length) return `mc's screen is still there: ${left[0]}`;
  let p = before.length - 1;
  while (p > 0 && !PROMPT.test(before[p])) p--;
  const line = before[p].trimEnd() + ' ' + cmd;
  let k = after.length - 1;
  while (k >= 0 && after[k] !== line) k--;
  if (k < 0) { k = 0; while (k < after.length && after[k] !== before[p]) k++; }
  if (k >= after.length) return `no line ${JSON.stringify(line)}`;
  for (let j = 1; j <= Math.min(k, p); j++) if (after[k - j] !== before[p - j]) return `row ${k - j}: ${JSON.stringify(after[k - j])}, was ${JSON.stringify(before[p - j])}`;
  return '';
}

// The whole of a terminal's test, given its io: the home directory unpacked, mc
// typed at the prompt, its first screen, the steps, Esc 0, the screen as it was,
// crc32; then the subshell
const prompt = s => s && PROMPT.test(s.filter(l => l).pop() || '');
async function session(name, io, ref, list) {
  const sh = async (cmd, ms = 60000) => {
    io.type(cmd + '\n');
    return io.wait(() => { const s = io.screen(); return prompt(s) && s.some(l => l.endsWith(cmd.slice(-20)) || /\$ ?$/.test(l)); }, ms);
  };
  io.type(`mkdir ${HOME}; tar x -C ${HOME} /bin/mchome.tgz; export HOME=${HOME}; cd ${HOME}; echo at home\n`);
  if (!check(await io.wait(() => { const s = io.screen(); return prompt(s) && s.includes('at home'); }, 120000), `${name}: the home directory`, show(io.screen() || [], 'the screen'))) return;
  const before = io.screen();
  const cmd = ['mc', ...ARGS].join(' ');
  io.type(cmd + '\n');
  // a run that fails leaves mc for what is tested next
  const giveUp = async () => { io.type('\x1b\x1b\x1b\x1b' + QUIT); await io.wait(() => prompt(io.screen()), 60000); };
  if (!check(await io.wait(() => sameRows(io.plain(ref.start), io.plain(io.screen())), 180000), `${name}: mc starts, its first screen gcc's`,
             diff(io.plain(ref.start), io.plain(io.screen())))) return giveUp();
  const ok = await drive(name, io, ref, list);
  if (!ok) return giveUp();
  io.type(QUIT);
  const done = await io.wait(() => prompt(io.screen()), 120000);
  const why = !done ? 'no prompt came back' : restored(before, io.screen(), cmd);
  check(!why, `${name}: Esc 0 leaves the shell's screen, with what was run from mc`, why + '\n' + show(io.screen() || [], 'the screen'));
  io.type(`crc32 ${FILE}\n`);
  const re = new RegExp(`(?:^|\\$ )([0-9a-f]{8}) (\\d+) ${FILE.replace('.', '\\.')}$`);
  let m = null;
  await io.wait(() => (m = (io.screen() || []).map(l => re.exec(l)).filter(Boolean).pop()), 60000);
  const host = ref.file ? `${crc32(ref.file)} ${ref.file.length}` : 'no file';
  check(m && `${m[1]} ${m[2]}` === host, `${name}: ${FILE} is gcc's, byte for byte (crc32 ${host})`, m ? m[0] : (io.screen() || []).join('\n'));
  await subshell(name, io);
}

// The subshell, C4IX's sh kept by mc (src/subshell/common.c): its prompt on the
// command line, what it runs seen with Ctrl-O, and the panel and it in the same
// directory, whichever of them moved
async function subshell(name, io) {
  const row = re => (io.screen() || []).some(l => re.test(l));
  const fail = () => show(io.screen() || [], 'the screen');
  io.type('cd ~/w/a\n');
  await io.wait(() => prompt(io.screen()), 60000);
  io.type('mc\n');
  const at = dir => l => l.includes(`c4ix:${dir.replace('~', HOME)}$`);
  let ok = check(await io.wait(() => row(/10Quit/) && (io.screen() || []).some(at('~/w/a')), 180000), `${name}: mc with the subshell, its prompt the shell's`, fail());
  if (ok && io.click) {
    const r = io.screen().findIndex(l => /cherry\.txt/.test(l));
    io.click(r, 5);
    ok = check(await io.wait(() => io.screen().slice(r + 1).some(l => /^. cherry\.txt/.test(l)), 60000), `${name}: the mouse: a click on a file puts the bar on it`, fail()) && ok;
  }
  if (ok) {
    // (the file it makes shows that it is done, and mc waiting for a key again)
    io.type('X=kept; echo from the subshell; echo > done.1\r');
    ok = check(await io.wait(() => row(/10Quit/) && row(/done\.1 .*done\.1/) && (io.screen() || []).some(at('~/w/a')), 60000), `${name}: a command run by the subshell`, fail()) && ok;
    io.type('\x0f');
    ok = check(await io.wait(() => row(/^from the subshell$/) && !row(/10Quit/), 60000), `${name}: Ctrl-O shows what it ran`, fail()) && ok;
    io.type('echo $X; cd dir\r');
    ok = check(await io.wait(() => row(/^kept$/) && (io.screen() || []).some(at('~/w/a/dir')), 60000), `${name}: the same shell still, with its variable`, fail()) && ok;
    io.type('\x0f');
    ok = check(await io.wait(() => row(/10Quit/) && row(/~\/w\/a\/dir/) && row(/deep\.txt/), 60000), `${name}: Ctrl-O back, and the panel where the shell went`, fail()) && ok;
    io.type('\r');                                  // on ..
    ok = check(await io.wait(() => row(/apple\.txt/) && (io.screen() || []).some(at('~/w/a')), 60000), `${name}: the shell goes where the panel does`, fail()) && ok;
  }
  io.type(QUIT);
  const back = await io.wait(() => prompt(io.screen()) && !row(/10Quit/), 120000);
  check(back, `${name}: mc ends with its subshell`, fail());
  io.type('ps\n');
  await io.wait(() => prompt(io.screen()) && row(/\bps\b/), 60000);
  check((io.screen() || []).filter(l => /\bmc\b/.test(l) && !/\$ /.test(l)).length === 0, `${name}: nothing of it left running`, fail());
}

// ---- the images' disk (hard links) with mchome.tgz on it, as /bin/mchome.tgz
function overlay(from, to) {
  if (!existsSync(to)) execFileSync('cp', ['-al', from, to]);
  const m = readFileSync(join(from, 'c4ix.vfs.txt'), 'utf8'), z = readFileSync(join(from, 'c4ix.sizes'), 'utf8');
  const key = /^(\s*)mc: .*\n/m.exec(m), f = join(T, 'mchome.tgz');
  // (never through a link to the images' own)
  const put = (n, b) => { writeFileSync(join(to, n + '.new'), b); renameSync(join(to, n + '.new'), join(to, n)); };
  put('x-mchome.tgz', readFileSync(f));
  put('c4ix.vfs.txt', m.replace(key[0], `${key[0]}${key[1]}mchome.tgz: x-mchome.tgz\n`));
  put('c4ix.sizes', z + `${statSync(f).size} x-mchome.tgz\n`);
  return to;
}

// ---- the disk as the page serves it: lazily
class LazyDisk extends Map {
  constructor(dir) { super(); this.dir = dir; const own = ['x-mchome.tgz', 'c4ix.vfs.txt', 'c4ix.sizes'];
    this.sizes = new Map([...JSON.parse(readFileSync(join(IMAGES, 'disk/index.json'), 'utf8')).filter(e => !own.includes(e[0])), ...own.map(n => [n, statSync(join(dir, n)).size])].map(e => [e[0], e[1]])); }
  has(n) { return super.has(n) || this.sizes.has(n); }
  get(n) {
    if (super.has(n)) return super.get(n);
    if (!this.sizes.has(n)) return undefined;
    const b = new Uint8Array(readFileSync(join(this.dir, n)));
    super.set(n, b);
    return b;
  }
}
const drives = () => {
  const store = new Map();
  return [{ files: new LazyDisk(DISK), writable: false, sink: null },
          { files: store, writable: true, sink: (n, b) => store.set(n, b), remove: n => store.delete(n) }];
};
// a machine on libjs, run until cond() or ms of real time
function libjs(opts) {
  const out = [];
  const vm = createMachine({ arenaMb: 64, drives: drives(), onByte: b => { out.push(b); opts.onByte && opts.onByte(b); }, ...opts.machine });
  boot(vm, new Uint8Array(readFileSync(join(IMAGES, 'c4ix32.c4r'))), ['c4ix32.c4r']);
  const m = { vm, halted: false, text: () => Buffer.from(out).toString('latin1') };
  m.run = () => {
    const r = vm.run(2e6);
    if (r === STOP.HALT || vm.dev.halted) m.halted = true;
    if (r === STOP.SLEEP) Atomics.wait(nap, 0, 0, 2);
    opts.pump && opts.pump();
  };
  m.until = (cond, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end && !m.halted) { if (cond()) return true; m.run(); }
    return !!cond();
  };
  return m;
}
// the console's boot: the prompt, and the root archive unpacked
function booted(name, m, type) {
  if (!check(m.until(() => /c4ix(@c4ix)?:\/\$/.test(m.text()), 600000), `${name}: C4IX boots`, m.text().slice(-400))) return false;
  const unpack = (/unpacking c4ix-root\.tgz in the background as task (\d+)/.exec(m.text()) || [])[1];
  if (unpack) {
    const n = m.text().length;
    type(`wait ${unpack}\n`);
    m.until(() => /c4ix(@c4ix)?:\/\$ ?$/.test(m.text().slice(n).trimEnd() + ' '), 600000);
  }
  return true;
}

const list = steps.slice();
const ref = reference('main', 25, 80, [...list, { keys: QUIT }]);
check(ref.run.status === 0 && ref.file, `gcc's mc: ${ref.screens.length} screens, ${ref.file ? ref.file.length : 'no'} bytes written, exit status ${ref.run.status}`);
const DISK = overlay(join(IMAGES, 'disk'), join(T, 'disk'));

// ---- the page's console
if (want('page')) {
  const term = new Terminal(null, 25, 80);
  const m = libjs({ onByte: b => term.write(b) });
  const io = {
    // as the page gives keys (libjs/keys.js): Ctrl-C the machine's interrupt,
    // and to a full-screen program every key as it is (typeBytes has CR as NL)
    type: s => { if (s === '\x03') m.vm.pendingSignal = 2; else if (m.vm.dev.rawKbd > 0) for (const b of Buffer.from(s, 'latin1')) m.vm.dev.rxFifo.push(b); else typeBytes(m.vm, new TextEncoder().encode(s)); },
    screen: () => { term.flush(); return term.screenText().split('\n').slice(0, 25); },
    cells: () => { term.flush(); return cells(term); },
    plain,
    wait: async (cond, ms) => m.until(cond, ms),
  };
  if (booted('page', m, io.type)) {
    await session('page', io, ref, list);
  }
}

// ---- the c4pc console: c4pc-host, its screen read back as it changes
// (c4pc64: the 64-bit disk's mc, on c4pc-host64w)
for (const [name, host, disk, kernel] of [
  ['c4pc', 'c4pc-host', DISK, join(IMAGES, 'c4ix32.c4r')],
  ['c4pc64', 'c4pc-host64w', want('c4pc64') && overlay(join(C4, '.c4pc/disk64'), join(T, 'disk64')), join(C4, '.c4pc/disk64/c4ix.c4r')]]) {
  if (!want(name)) continue;
  const vt = join(T, `${name}.vt`);
  const log = openSync(join(T, `${name}.log`), 'w');
  const p = spawn(join(C4, host), ['-i', '--mmu', '-hz', '200', '-m', '64', '--vt-live', vt, '-d', disk, kernel],
    { cwd: C4, stdio: ['pipe', log, log] });
  let exited = false;
  p.on('exit', () => { exited = true; });
  const read = () => { try { return readFileSync(vt, 'utf8').split('\n'); } catch { return null; } };
  const io = {
    type: s => p.stdin.write(Buffer.from(s, 'latin1')),
    screen: () => { const l = read(); return l && l.length > 25 ? l.slice(0, 25) : null; },
    plain,
    wait: async (cond, ms) => {
      const end = Date.now() + ms;
      while (Date.now() < end && !exited) { if (cond()) return true; await sleep(100); }
      return !!cond();
    },
  };
  const ok = await io.wait(() => (io.screen() || []).some(l => PROMPT.test(l)), 600000);
  if (check(ok, `${name}: C4IX boots on ${host}`, readFileSync(join(T, `${name}.log`), 'latin1').slice(-400))) {
    const log0 = () => readFileSync(join(T, `${name}.log`), 'latin1');
    const unpack = (/unpacking c4ix-root\.tgz in the background as task (\d+)/.exec(log0()) || [])[1];
    if (unpack) {
      io.type(`wait ${unpack}\n`);
      const done = new RegExp(`^\\[${unpack}\\] done`);
      await io.wait(() => { const l = (io.screen() || []).filter(l => l); return l.some(x => done.test(x)) && PROMPT.test(l.pop() || ''); }, 600000);
    }
    await session(name, io, ref, list);
  }
  io.type('shutdown\n');
  await io.wait(() => exited, 60000);
  if (!exited) p.kill('SIGKILL');
  closeSync(log);
}

// ---- the desktop's Terminal: mc from its Go menu entry
if (want('desktop')) {
  let SW = 800, SH = 600;
  const TASK_H = 30;
  const gui = new GuiDevice({ w: 640, h: 480 });
  // the last frame presented, as test-desktop reads it, but a rectangle drawn
  // over a string covers it within a frame too (one window over another)
  let frame = [], cur = [], rects = [], curRects = [], clip = null;
  const within = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  const cut = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y }; };
  const pump = () => {
    const words = gui.drain();
    let sized = null;
    for (let i = 0; words && i < words.length; i += words[i]) {
      const t = words[i + 1];
      if (t === CMD.CLEAR) { cur = []; curRects = []; }
      if (t === CMD.CLIP) clip = { x: words[i + 2], y: words[i + 3], w: words[i + 4], h: words[i + 5] };
      if (t === CMD.NOCLIP) clip = null;
      if (t === CMD.RECT) {
        const r = { x: words[i + 2], y: words[i + 3], w: words[i + 4], h: words[i + 5], rgb: words[i + 6] };
        const v = clip ? cut(r, clip) : r;
        if (v.w > 0 && v.h > 0) {
          cur = cur.filter(s => !within(v, s.x, s.y));
          curRects = curRects.filter(q => !(within(v, q.x, q.y) && within(v, q.x + q.w - 1, q.y + q.h - 1)));
        }
        curRects.push(r);
      }
      if (t === CMD.TEXT2) {
        const n = words[i + 8];
        let s = '';
        for (let k = 0; k < n; k++) s += String.fromCharCode((words[i + 9 + (k >> 2)] >>> ((k & 3) * 8)) & 0xff);
        if (!clip || within(clip, words[i + 2], words[i + 3])) cur.push({ x: words[i + 2], y: words[i + 3], s, adv: words[i + 7] });
      }
      if (t === CMD.PRESENT) { frame = cur.slice(); rects = curRects.slice(); }
      if (t === CMD.SIZE) sized = { w: words[i + 2], h: words[i + 3] };
    }
    if (sized && (sized.w !== gui.w || sized.h !== gui.h)) { gui.event({ kind: 'resize', ...sized }); SW = sized.w; SH = sized.h; }
  };
  const m = libjs({ machine: { gui }, pump });
  const ev = e => { gui.event(e); m.run(); };
  const click = (x, y) => { ev({ kind: 'move', x, y, buttons: 0 }); ev({ kind: 'down', x, y, button: 0 }); ev({ kind: 'up', x, y, button: 0 }); };
  const drag = (x0, y0, x1, y1) => {
    ev({ kind: 'move', x: x0, y: y0, buttons: 0 }); ev({ kind: 'down', x: x0, y: y0, button: 0 });
    for (let k = 1; k <= 4; k++) ev({ kind: 'move', x: x0 + ((x1 - x0) * k) / 4, y: y0 + ((y1 - y0) * k) / 4, buttons: 1 });
    ev({ kind: 'up', x: x1, y: y1, button: 0 });
  };
  const has = re => frame.some(t => typeof re === 'string' ? t.s.trimEnd() === re : re.test(t.s));
  const clickText = s => { const t = frame.filter(t => typeof s === 'string' ? t.s.trimEnd() === s : s.test(t.s)).pop(); if (!t) return false; click(t.x + 5, t.y + 5); return true; };
  // a byte as the key that types it
  const VK = { [K.up]: 38, [K.down]: 40, [K.right]: 39, [K.left]: 37, [K.home]: 36, [K.end]: 35, [K.ins]: 45, [K.del]: 46, [K.pgup]: 33, [K.pgdn]: 34 };
  for (let k = 1; k <= 10; k++) VK[K[`F${k}`]] = 111 + k;
  const key = ch => {
    if (VK[ch]) { ev({ kind: 'keydown', code: VK[ch], char: 0, mods: 0 }); return; }
    const named = { '\n': 13, '\r': 13, '\x1b': 27, '\t': 9 };
    const c = ch.charCodeAt(0);
    if (c < 32 && named[ch] === undefined) {
      // Ctrl and the key of that letter (^W: Ctrl-W)
      const k = String.fromCharCode(c + 64);
      ev({ kind: 'keydown', code: k.charCodeAt(0), char: k.toLowerCase().charCodeAt(0), mods: 2 });
      return;
    }
    const code = named[ch] ?? ch.toUpperCase().charCodeAt(0);
    ev({ kind: 'keydown', code, char: ch === '\n' || ch === '\r' ? 10 : ch === '\x1b' ? 0 : c, mods: 0 });
  };
  // mc's Terminal's grid: its scroll bar (16 wide, as tall as its rows), the one
  // that came with its window (its top, top, stays where it is when the window's
  // corner is dragged), and its text's left edge x0. The desktop's own Terminal,
  // its shell ended, stays open beside it.
  const bars = () => rects.filter(r => r.w === 16 && r.rgb === 0xe0e0e0 && (r.h - 4) % 16 === 0);
  let top = null;
  const bar = () => bars().filter(r => r.y === top).pop();
  let x0 = null;
  const grid = () => {
    const b = bar();
    if (!b || x0 === null) return null;
    const rows = (b.h - 4) / 16, cols = (b.x - 2 - x0) / 8, y0 = b.y + 2;
    const g = Array.from({ length: rows }, () => new Array(cols).fill(' '));
    for (const t of frame) {
      if (t.adv !== 8 || t.x < x0 || t.y <= y0 || t.y >= y0 + rows * 16) continue;
      const r = (t.y - 1 - y0) / 16, c = (t.x - x0) / 8;
      if (r !== Math.floor(r) || c !== Math.floor(c)) continue;
      for (let k = 0; k < t.s.length && c + k < cols; k++) g[r][c + k] = t.s[k];
    }
    return g.map(r => r.join('').trimEnd());
  };
  const io = {
    type: s => { for (const ch of s.match(/\x1b\[[0-9;]*~|\x1bO.|[^]/g)) key(ch); },
    screen: grid,
    plain: unframed,
    click: (r, c) => click(x0 + c * 8 + 4, bar().y + 2 + r * 16 + 8),
    wait: async (cond, ms) => m.until(cond, ms),
    resize: async ([r, c]) => {
      const b = bar(), cx = b.x + 16 + 2, cy = b.y + b.h + 2;
      drag(cx, cy, cx + RESIZE.dc * 8, cy + RESIZE.dr * 16);
    },
  };
  if (booted('desktop', m, s => typeBytes(m.vm, new TextEncoder().encode(s)))) {
    typeBytes(m.vm, new TextEncoder().encode('mkdir /etc\n'));
    typeBytes(m.vm, new TextEncoder().encode('echo scheme 0 bg -1 wall 1 saver 0 wait 5 > /etc/desktop.cfg\n'));
    typeBytes(m.vm, new TextEncoder().encode('desktop\n'));
    check(m.until(() => /desktop: running on the display/.test(m.text()), 600000), 'desktop: the desktop starts', m.text().slice(-400));
    const first = m.until(() => frame.some(t => /c4ix(@c4ix)?:\/\$/.test(t.s)), 600000);
    // its own Terminal closed, so mc's is the only one
    if (first) { io.type('exit\n'); m.until(() => !frame.some(t => /c4ix(@c4ix)?:\/\$/.test(t.s)), 60000); }
    click(20, SH - TASK_H + 12);
    m.until(() => has('Accessories'), 60000);
    clickText('Accessories');
    const entry = m.until(() => has('File Manager (mc)'), 60000);
    check(entry, 'desktop: Go > Accessories has File Manager (mc)', frame.map(t => t.s).join(' | ').slice(0, 800));
    if (entry) {
      // the size the Terminal will have before Esc 0, for gcc's run
      const dlist = [...list, { size: [25 + RESIZE.dr, 80 + RESIZE.dc] }];
      const dref = reference('desktop', 25, 80, [...dlist, { keys: QUIT }]);
      process.on('exit', () => writeFileSync(join(T, 'desktop-frame.json'), JSON.stringify({ x0, bar: bar(), frame }, null, 0)));
      // a Terminal of its own, at 80 columns: its grid's left edge from its scroll bar
      const had = new Set(bars().map(r => `${r.x},${r.y}`));
      clickText('File Manager (mc)');
      m.until(() => bars().some(r => !had.has(`${r.x},${r.y}`) && r.h === 25 * 16 + 4), 120000);
      const b0 = bars().find(r => !had.has(`${r.x},${r.y}`));
      top = b0 ? b0.y : null;
      x0 = b0 ? b0.x - 80 * 8 - 2 : null;
      const row = re => (io.screen() || []).some(l => re.test(l));
      if (check(b0 && m.until(() => row(/10Quit/) && row(/c4ix:\S*\$/), 180000), "desktop: the menu's mc, in a Terminal 25 by 80, with its subshell",
                b0 ? show(io.screen() || [], 'the screen') : 'no new scroll bar')) {
        io.type(QUIT);
        check(m.until(() => prompt(io.screen()), 60000), 'desktop: Esc 0 leaves its shell', show(io.screen() || [], 'the screen'));
        await session('desktop', io, dref, dlist);
      }
    }
  }
}

console.log(fails ? `test-mc: ${fails} FAILED (the screens are in .mc/t)` : 'test-mc: OK');
process.exit(fails ? 1 : 0);
