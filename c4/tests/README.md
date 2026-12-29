# test-mc

`make test-mc`, from c4's root (c4 includes this repository's `c4.mk` from
`ports/mc`), holds C4IX's Midnight Commander to gcc's build of the same source,
with the same `config.h`, glib, PCRE2, ncurses, terminfo entry and data files.

| file | what it is |
|---|---|
| `script.mjs` | the keys, a step a checkpoint: the panels, the viewer, copy, rename, delete and make directory with their dialogs, the editor, the menus, a command typed at the command line, archives, the help |
| `mkhome.py` | the home directory they are in: for gcc's mc a directory, for C4IX's an archive it unpacks, every file's time the same |
| `hostmc.py` | gcc's mc (`.mc/host/mc`) under a pty with `TERM=c4ix`, the keys typed a step at a time, its output and where each step's ended |
| `test-mc.mjs` | the runner |

gcc's output is drawn by the page's terminal (`src/c4bb/web/panels.js`'s
`Terminal`, in node) at each step, at the size the terminal under test has. Then
C4IX's `/bin/mc` gets the same keys in each of C4IX's terminals, and after each
step its screen's text must be that one, but for the dates of files the steps made,
the sizes of directories and the prompt before mc's command line:

- **page**: the page's console, C4IX on libjs in node, 25 by 80. At the steps
  marked `styles` every cell's colours must be gcc's too.
- **desktop**: the desktop's Terminal. mc is started from Go > Accessories > File
  Manager (mc), in a Terminal of its own; after the steps its window is made
  10 columns narrower and 5 rows shorter, and mc must draw gcc's screen at that
  size.
- **c4pc**: the c4pc console. C4IX on c4pc-host with the MMU.
- **c4pc64**: the same on c4pc-host64w, the 64-bit disk's mc: an LP64
  program when c4 made that disk with `PORTS_LP64=1` (c4's plan-lp64 L8c).

In each, Esc 0 must leave the shell's screen as it was with what was run from mc
under it, and the file the steps edited must be gcc's, byte for byte (`crc32`).

Those steps run without the subshell (`mc -u`): gcc's mc cannot use the host's
`sh` for one. After them mc is started with it and the subshell is tested by
itself (and, on the desktop, the mouse): its prompt on mc's command line, Ctrl-O there and back, a variable kept
from one command to the next, the panel following the shell's `cd` and the shell
the panel, and nothing left running when mc ends.

A failing step leaves both screens in `.mc/t` (`NAME-STEP.want`,
`NAME-STEP.got`), with gcc's runs (`*.host.json`). `node
ports/mc/c4/tests/test-mc.mjs page` runs one terminal.
