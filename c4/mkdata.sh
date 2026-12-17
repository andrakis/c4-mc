#!/bin/sh
# mkdata.sh MC-DIR OUT -- Midnight Commander's data files as its configure and
# make would install them, into OUT/share (/usr/share/mc) and OUT/etc (/etc/mc):
# the help, made from the manual by its own man2hlp; the charset list; the skins,
# the syntax files, and the settings. The .in files' names are filled in by
# hand. C4IX's own mc.ext.ini,
# mc.keymap, mc.menu and sfs.ini, for what C4IX has, are c4/etc's.
set -e
S=$1; O=$2
mkdir -p "$O/share/help" "$O/share/hints" "$O/share/skins" "$O/share/syntax" "$O/etc"
V=$(sed -n 's/^#define MC_CURRENT_VERSION "\(.*\)"/\1/p' "$S/c4/include/mc-version.h")
fill () {
    sed -e 's|@PERL_FOR_BUILD@|/usr/bin/perl|g; s|@PERL@|perl|g; s|@PYTHON@|python|g; s|@RUBY@|ruby|g' \
        -e 's|@PACKAGE@|mc|g; s|@MANDOC@|-mandoc|g; s|@MAN_FLAGS@||g; s|@EXTHELPERSDIR@|/usr/lib/mc/ext.d/|g' \
        -e "s|@DISTR_VERSION@|$V|g; s|@MAN_VERSION@|$V|g; s|@DATE_OF_MAN_PAGE@||g; s|%DATE_OF_MAN_PAGE%||g; s|%DISTR_VERSION%|$V|g; s|%sysconfdir%|/etc|g; s|%pkgdatadir%|/usr/share/mc|g" "$1"
}
fill "$S/src/man2hlp/man2hlp.in" > "$O/man2hlp"
fill "$S/doc/man/mc.1.in" > "$O/mc.1"
perl "$O/man2hlp" "$O/mc.1" "$S/doc/hlp/xnc.hlp" "$O/share/help/mc.hlp"
fill "$S/misc/mc.charsets.in" > "$O/share/mc.charsets"
cp "$S/doc/hints/mc.hint" "$O/share/hints/"
cp "$S/misc/skins/"*.ini "$O/share/skins/"
cp "$S/misc/syntax/"*.syntax "$O/share/syntax/"
fill "$S/misc/syntax/Syntax.in" > "$O/share/syntax/Syntax"
cp "$S/misc/filehighlight.ini" "$S/misc/mc.default.keymap" "$S/misc/mc.emacs.keymap" "$S/misc/mc.vim.keymap" "$O/etc/"
fill "$S/misc/mcedit.menu.in" > "$O/etc/mcedit.menu"
for f in mc.ext.ini mc.keymap mc.menu sfs.ini; do
    cp "$S/c4/etc/$f" "$O/etc/$f"
done
if grep -l '@[A-Z_]*@' "$O"/share/help/* "$O"/share/mc.charsets "$O"/share/syntax/Syntax "$O"/etc/*; then
    echo "mkdata.sh: names left to fill in" >&2
    exit 1
fi
