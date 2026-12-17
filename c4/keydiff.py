#!/usr/bin/env python3
# keydiff.py MC-DIR -- the keys misc/mc.default.keymap gives that differ from those
# built into mc (src/keymap.c): what c4/etc/mc.keymap must have
import re, sys
s = open(sys.argv[1] + '/src/keymap.c').read()
defs = {}
for name, body in re.findall(r'static const global_keymap_ini_t (default_\w+)\[\] = \{(.*?)\n\};', s, re.S):
    defs[name] = dict(re.findall(r'\{\s*"(\w+)",\s*"([^"]*)"\s*\}', body))
secs = {m: n for n, m in re.findall(r'#define (KEYMAP_SECTION_\w+)\s+"([^"]+)"', open(sys.argv[1] + '/lib/keybind.h').read() + open(sys.argv[1] + '/src/keymap.h').read())} 
which = re.findall(r'\{?\s*(KEYMAP_SECTION_\w+|"[\w:]+")\s*,\s*(default_\w+)', s)
which += [(b, a) for a, b in re.findall(r'create_default_keymap_section \(\w+, (\w+), (\w+)\)', s)]
print(len(defs), 'tables', which[:3], s[s.index('create_default_keymap'):][:100].replace('\n', ' '))
names = {v: k for k, v in secs.items()}
sec, f = None, {}
for l in open(sys.argv[1] + '/misc/mc.default.keymap'):
    l = l.rstrip('\n')
    if l.startswith('['): sec = l.strip('[]'); f[sec] = {}
    elif l and l[0] != '#' and '=' in l: k, v = l.split('=', 1); f[sec][k.strip()] = v.strip()
norm = lambda v: sorted(x.strip().lower() for x in v.split(';') if x.strip())
for s_, kv in f.items():
    best = min(defs, key=lambda d: len(set(defs[d].items()) ^ set(kv.items())))
    a, b = defs[best], kv
    for k in sorted(set(a) | set(b)):
        if norm(a.get(k, '')) != norm(b.get(k, '')): print(s_, best, k, 'built in', repr(a.get(k)), 'file', repr(b.get(k)))
