#!/usr/bin/env python3
# mkhome.py DIR OUT.tgz -- the home directory test-mc's steps are in, made in
# DIR for gcc's mc and packed as OUT.tgz (ustar) for C4IX's: w/a and w/b, the two
# panels; a tar.gz and a cpio archive; and mc's settings (.config/mc/ini) with
# the hint line and the free space off. Every file's time is the same in both.
import gzip, io, os, sys, tarfile

out, tgz = sys.argv[1:3]
T0 = 1577934245                         # 2020-01-02 03:04:05 UTC
lines = lambda n, w: ''.join(f'{w} {i}: ' + 'abcdefghijklmnopqrstuvwxyz'[: 3 + i * 7 % 23] + '\n' for i in range(1, n + 1))
C = '''/* banana.c: a file to edit */
#include <stdio.h>
#define PEEL(n) ((n) * 3)

static const char *name = "banana";

int main (int argc, char **argv)
{
    int i, sum = 0;                     // a count
    for (i = 0; i < 10; i++)
        sum += PEEL (i);
    if (sum > 0x40 && argc == 1)
        printf ("%s: %d\\n", name, sum);
    return 0;
}
'''
def member(name, data, mode=0o644):
    t = tarfile.TarInfo(name)
    t.size, t.mtime, t.mode = len(data), T0 + 60 * len(name), mode
    t.uname = t.gname = 'root'
    return t
def tar(files, gz=True):
    b = io.BytesIO()
    with tarfile.open(fileobj=b, mode='w', format=tarfile.USTAR_FORMAT) as a:
        for n, d in files:
            if d is None:
                t = member(n, b'', 0o755); t.type = tarfile.DIRTYPE
                a.addfile(t)
            else: a.addfile(member(n, d), io.BytesIO(d))
    return gzip.compress(b.getvalue(), mtime=0) if gz else b.getvalue()
def cpio(files):                        # the new ASCII format
    b = b''
    for k, (n, d) in enumerate(files + [('TRAILER!!!', b'')]):
        n = n.encode() + b'\0'
        mode = 0 if d is None or n[:7] == b'TRAILER' else 0o100644
        if d is None: mode, d = 0o040755, b''
        h = '070701' + ''.join('%08X' % v for v in (k + 1, mode, 0, 0, 1, T0, len(d), 0, 0, 0, 0, len(n), 0))
        b += h.encode() + n
        b += b'\0' * (-len(b) % 4) + d
        b += b'\0' * (-len(b) % 4)
    return b + b'\0' * (-len(b) % 512)

inner = [('box', None), ('box/inner.txt', lines(40, 'inner').encode()), ('box/small.txt', b'small\n')]
files = [
 ('.config', None), ('.config/mc', None),
 ('.config/mc/ini', b'[Midnight-Commander]\nauto_save_setup=false\nconfirm_exit=false\nfree_space=false\n\n[Layout]\nmessage_visible=false\nfree_space=false\n'),
 ('.cache', None), ('.local', None), ('w', None),
 ('w/a', None), ('w/a/apple.txt', lines(60, 'apple').encode()), ('w/a/banana.c', C.encode()), ('w/a/bytes.bin', bytes(range(256)) * 2),
 ('w/a/cherry.txt', b'cherries\n' * 12), ('w/a/box.tar.gz', tar(inner)), ('w/a/box.cpio', cpio(inner)), ('w/a/dir', None), ('w/a/dir/deep.txt', b'deep\n'),
 ('w/b', None), ('w/b/old.txt', b'old\n'),
]
for n, d in files:
    p = os.path.join(out, n)
    if d is None: os.makedirs(p, exist_ok=True)
    else: open(p, 'wb').write(d)
for n, d in reversed(files):
    os.chmod(os.path.join(out, n), 0o755 if d is None else 0o644)
    os.utime(os.path.join(out, n), (T0 + 60 * len(n),) * 2)
# (the directories again at the end, deepest first: making what is in one changes its time)
open(tgz, 'wb').write(tar(files + [f for f in reversed(files) if f[1] is None]))
