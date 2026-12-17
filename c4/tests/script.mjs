// script.mjs -- what test-mc types (README.md here): mc -u w/a w/b in the home
// directory mkhome.py made, and a step at a time from there. Each step is a
// checkpoint, where C4IX's screen must be gcc's; tail: the shell's screen,
// where its last lines must be.
// Keys as the c4ix terminal sends them to a program in its keypad mode; the
// desktop's are made into the keys themselves (test-mc.mjs). Esc and a digit
// is a function key too. Ctrl-C is not used: the consoles have it as the
// machine's interrupt.
export const K = {
  F1: '\x1bOP', F2: '\x1bOQ', F3: '\x1bOR', F4: '\x1bOS', F5: '\x1b[15~', F6: '\x1b[17~', F7: '\x1b[18~', F8: '\x1b[19~',
  F9: '\x1b[20~', F10: '\x1b[21~', up: '\x1bOA', down: '\x1bOB', right: '\x1bOC', left: '\x1bOD', home: '\x1bOH', end: '\x1bOF',
  ins: '\x1b[2~', del: '\x1b[3~', pgup: '\x1b[5~', pgdn: '\x1b[6~',
};
const ctrl = c => String.fromCharCode(c.charCodeAt(0) & 31);
const esc = c => '\x1b' + c;
export const FILE = 'w/b/edited.c';                   // what the steps leave, compared byte for byte
export const steps = [
  { what: 'Down, End, Home: along the panel', keys: K.down + K.end + K.home + K.down + K.down, styles: true },
  { what: 'F3: a file viewed', keys: K.F3, styles: true },
  { what: 'PgDn in the viewer', keys: K.pgdn },
  { what: 'F4: in hexadecimal', keys: K.F4, styles: true },
  { what: 'F10: out of the viewer', keys: K.F10 },
  { what: 'Ctrl-S and a name: to banana.c', keys: ctrl('S') + 'ban' },
  { what: 'F5: the copy dialog', keys: '\r'.slice(1) + K.F5, styles: true },
  { what: 'Enter: copied to the other panel', keys: '\r' },
  { what: 'Tab, and down to it', keys: '\t' + K.home + K.down },
  { what: 'F6: the rename dialog', keys: K.F6 },
  { what: 'renamed to edited.c', keys: ctrl('A') + ctrl('K') + 'edited.c\r' },
  { what: 'Esc 4: the editor, in C colours', keys: ctrl('S') + 'edi' + K.F4, styles: true },
  { what: 'a line typed', keys: K.down + K.down + K.end + '\r/* typed in mc */ int added = 42;', styles: true },
  { what: 'F7: searched for', keys: K.F7 + 'return' },
  { what: 'found', keys: '\r' },
  { what: 'F8: a line deleted', keys: K.F8 },
  { what: 'F2: the save dialog', keys: K.F2 },
  { what: 'saved', keys: '\r' },
  { what: 'Esc 0: out of the editor', keys: esc('0') },
  { what: 'Esc 7: a directory made', keys: esc('7') + 'made here\r' },
  { what: 'Insert: two tagged in the other panel', keys: '\t' + K.home + K.down + K.down + K.ins + K.ins, styles: true },
  { what: 'F5: the two to copy', keys: K.F5 },
  { what: 'copied', keys: '\r' },
  { what: 'F8: one to delete', keys: '\t' + ctrl('S') + 'app' + K.F8, styles: true },
  { what: 'Enter: deleted', keys: '\r' },
  { what: 'F8: the directory made', keys: ctrl('S') + 'made' + K.F8 },
  { what: 'Enter: deleted too', keys: '\r' },
  { what: 'Esc 9: the menu bar', keys: esc('9') },
  { what: 'Down: a menu open', keys: K.down, styles: true },
  { what: 'Left, Left: the Command menu', keys: K.left + K.left },
  { what: 'Esc Esc: closed', keys: '\x1b\x1b' },
  { what: 'a command typed at the line and run, its file in the panel', keys: 'echo one two > line.txt\r' },
  { what: 'Ctrl-O: the shell\'s screen, with the command', keys: ctrl('O'), tail: true },
  { what: 'a key: the panels again', keys: ' ' },
  { what: 'Enter on a .tar.gz: the archive as a directory', keys: '\t' + ctrl('S') + 'box.tar' + '\r' },
  { what: 'and one in it', keys: K.down + '\r' },
  { what: 'F5: a file to copy out of it', keys: K.end + K.F5 },
  { what: 'copied', keys: '\r' },
  { what: 'Enter on .., twice: out of the archive', keys: K.home + '\r' + K.home + '\r' },
  { what: 'Enter on a .cpio, and the directory in it', keys: ctrl('S') + 'box.cpio' + '\r' + K.down + '\r' },
  { what: 'F3: a file viewed inside it', keys: K.down + K.F3 },
  { what: 'F10, and out', keys: K.F10 + K.home + '\r' + K.home + '\r' },
  { what: 'Ctrl-\\\\: the directory hotlist', keys: '\x1c' },
  { what: 'Esc Esc: closed', keys: '\x1b\x1b' },
  { what: 'Esc 1: the help', keys: esc('1'), styles: true },
  { what: 'Enter: the contents of the help', keys: '\r' },
  { what: 'PgDn in it', keys: K.pgdn },
  { what: 'Esc 0: out of it', keys: esc('0') },
  { what: 'M-?: the find dialog, a name asked for', keys: esc('?') + ctrl('A') + ctrl('K') + '*.txt' },
  { what: 'found', keys: '\r' },
  { what: 'Esc Esc: closed', keys: '\x1b\x1b' },
  { what: 'F9 s: the sort order', keys: K.F9 + K.down + 's' },
  { what: 'Esc Esc: closed', keys: '\x1b\x1b' },
  { what: 'C-x d: the panels compared', keys: ctrl('X') + 'd' },
  { what: 'Enter: what each has that the other has not, tagged', keys: '\r', styles: true },
  { what: 'M-t: the next listing format', keys: esc('t') },
  { what: 'M-t three times: back', keys: esc('t') + esc('t') + esc('t') },
];
export const QUIT = esc('0');
