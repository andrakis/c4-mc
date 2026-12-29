# Midnight Commander for C4IX

This branch, `c4`, is GNU Midnight Commander at upstream's tag `4.8.33`
(MidnightCommander/mc) with C4IX's port on top. c4 (andrakis/c4) has it as the
submodule `ports/mc` and includes `c4.mk` from it (c4's `ports/README.md`). It
links with `ports/ncurses`, `ports/glib` and `ports/pcre2`, and is not built
without them.

| path | what it is |
|---|---|
| `c4.mk` | c4's rules: mc's units by c4lc for 32 and 64 bits (`.mc/32`, `.mc/64`; `.mc/lp64` with `PORTS_LP64=1`), its data (`.mc/data`), `gcc -m32`'s build of the same (`.mc/host/mc`), `test-mc` |
| `c4-images.sh` | its part of c4's image builds: mc linked, and its data put on the disk |
| `c4ix.vfs.txt` | its block of C4IX's manifest: `/bin/mc`, `mcedit`, `mcview` and `mcdiff`, `/etc/mc`, `/usr/share/mc`, the Go menu's entry |
| `c4/units.txt`, `c4/needs.txt` | the units, and the ports it needs first |
| `c4/include` | `config.h`, by hand, what configure would have found; `mc-version.h`; gnulib's `stdckdint.h` |
| `c4/mkdata.sh` | makes the data files as upstream's `make install` does: the help from the manual, the skins, the syntax files |
| `c4/etc` | C4IX's own `mc.ext.ini`, `mc.menu` and `sfs.ini`, which name only what C4IX has, and `mc.keymap`, only the keys that are not built in (`c4/keydiff.py`) |
| `c4/disk-sources.txt` | which of these files C4IX's disk has in `/usr/ports/mc` |
| `c4/tests` | `test-mc` (its README.md) |

At 64 bits mc is an ILP64 program, as the 64-bit disk's are, but with c4's
`PORTS_LP64=1` an LP64 one (c4's plan-lp64 L8c): its units compiled `-mlp64`
(a 4-byte `int`, as gcc -m64's), in `.mc/lp64`, and linked with the LP64
copies of glib, PCRE2 and libiconv and with `/lib/lp64/libncurses.c4s` and
`libc.c4s`. `config.h` needs nothing for it: its sizes (`long`, `off_t`) are
8 under either model at 64 bits. `-D __C4IX_UNSIGNED_SIZE_T=2`, which the
units have in each model, changes nothing under `-mlp64`, where `size_t` is
`unsigned long` anyway.

## What it has

The mouse, where the terminal has one (the desktop's Terminal, an xterm over
ssh); the panels, the editor and the viewer, the file comparison, the subshell, tar and
cpio archives as directories (gzip's too, through `gunzip`), the skins and the
help. The skins for 16 colours work everywhere; those for 256 need a terminal
that has them.

Not here: the network and shell filesystems (ftp, sftp, shell links), the
external ones (extfs, whose scripts need Perl and Python), translations and UTF-8: the locale is C, and a byte above 126 is shown as a dot
or, with the display code page set (Options > Display bits), as that page's
character.

## What is changed in mc's own files

Each is a commit of its own.

- **The subshell** (`src/subshell/common.c`, `lib/shell.c`). Elsewhere the shell
  stops itself before each prompt (`kill -STOP $$`), mc sees that, reads where the
  shell is from a pipe, and lets it go on with SIGCONT. C4IX has no stopped
  processes. There the shell's `PROMPT_COMMAND` writes where it is to the same
  pipe and reads a line from a second one, which mc writes where it would have
  sent the signal. Ctrl-O, commands from the command line and the panel following
  the shell's `cd` work as elsewhere.
- **The terminal** (`lib/tty/tty.c`): `c4ix` is one like xterm, and so is any
  `c4ix-NAME`, like `c4ix-256color`, the desktop's Terminal. So mc does not
  stop for a key after each command, Ctrl-O works without the subshell, and the
  mouse is asked for.
- **Callbacks** (`lib/event`, `lib/widget/group.c`) are called with as many
  arguments as they take: see `ports/glib`'s `c4/README.md`.
