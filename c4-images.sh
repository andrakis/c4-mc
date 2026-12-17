# c4-images.sh c4ix|c4ix64 -- Midnight Commander's part of c4's build-images.sh
# (c4ix) and of c4pc's src/c4pc/disk64.sh (c4ix64), which source it from c4's
# root (ports/README.md in c4), after ncurses's, PCRE2's and glib's
# (c4/needs.txt). mc linked with the static glib, PCRE2 and iconv and the shared
# libncurses and libc as c4ix-mc.c4r, which c4ix.vfs.txt names /bin/mc, mcedit,
# mcview and mcdiff; and its data, c4ix-mc/share and c4ix-mc/etc, which are
# /usr/share/mc and /etc/mc. Only C4IX has it.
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
    if [ -f .mc/data.made ] && [ -f $T/lib/libglib.c4l ] && [ -f $T/lib/libncurses.c4s ]; then
        say "Midnight Commander, at 64 bits"
        $LINK $(sed 's|^|.mc/64/|; s|\.c$|.c4o|' ports/mc/c4/units.txt) $T/lib/libglib.c4l $T/lib/libpcre2.c4l $T/lib/libiconv.c4l \
            -l $T/lib/libncurses.c4s -l $T/lib/libc.c4s -o "$OUT/c4ix-mc.c4r" > /dev/null
        mkdir -p "$OUT/c4ix-mc"
        cp -r .mc/data/share .mc/data/etc "$OUT/c4ix-mc/"
    fi ;;
esac
