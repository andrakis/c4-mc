# c4-images.sh c4ix|c4ix64 -- Midnight Commander's part of c4's build-images.sh
# (c4ix) and of c4pc's src/c4pc/disk64.sh (c4ix64), which source it from c4's
# root (ports/README.md in c4), after ncurses's, PCRE2's and glib's
# (c4/needs.txt). mc linked with the static glib, PCRE2 and iconv and the shared
# libncurses and libc as c4ix-mc.c4r, which c4ix.vfs.txt names /bin/mc, mcedit,
# mcview and mcdiff; and its data, c4ix-mc/share and c4ix-mc/etc, which are
# /usr/share/mc and /etc/mc. Only C4IX has it. At 64 bits, with c4's
# PORTS_LP64=1 (plan-lp64 L8c), an LP64 program: make's .mc/lp64 objects
# (c4lc -mlp64) linked with the LP64 copies of those libraries ($T/lib/lp64).
case "$1" in
c4ix)
    # make's objects and data (c4.mk), and the libraries kept as they were made
    if [ -f .mc/data.made ] && [ -f $PB/lib/libglib.c4l ] && [ -f $PB/lib/libpcre2.c4l ] && [ -f $PB/lib/libncurses.c4s ]; then
        say "linking Midnight Commander for C4IX"
        ./c4rlink32 $(sed 's|^|.mc/32/|; s|\.c$|.c4o|' ports/mc/c4/units.txt) $PB/lib/libglib.c4l $PB/lib/libpcre2.c4l $PB/lib/libiconv.c4l \
            -l $PB/lib/libncurses.c4s -l $PB/lib/libc.c4s -o $DISK/c4ix-mc.c4r > /dev/null
        mkdir -p $DISK/c4ix-mc
        cp -r .mc/data/share .mc/data/etc $DISK/c4ix-mc/
    fi ;;
c4ix64)
    MCO=.mc/64 MCL=$T/lib
    [ "${PORTS_LP64:-}" = 1 ] && MCO=.mc/lp64 MCL=$T/lib/lp64
    if [ -f .mc/data.made ] && [ -f $MCO/$(sed -n '1s/\.c$/.c4o/p' ports/mc/c4/units.txt) ] && [ -f $MCL/libglib.c4l ] && [ -f $MCL/libncurses.c4s ]; then
        say "Midnight Commander, at 64 bits${PORTS_LP64:+ (PORTS_LP64=$PORTS_LP64: $MCO)}"
        $LINK $(sed "s|^|$MCO/|; s|\.c\$|.c4o|" ports/mc/c4/units.txt) $MCL/libglib.c4l $MCL/libpcre2.c4l $MCL/libiconv.c4l \
            -l $MCL/libncurses.c4s -l $MCL/libc.c4s -o "$OUT/c4ix-mc.c4r" > /dev/null
        mkdir -p "$OUT/c4ix-mc"
        cp -r .mc/data/share .mc/data/etc "$OUT/c4ix-mc/"
    fi ;;
esac
