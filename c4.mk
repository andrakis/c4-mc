# c4.mk -- Midnight Commander's part of c4's Makefile. c4 includes it from
# ports/mc/c4.mk, its submodule, and runs it from c4's root, with c4's tools
# and variables (ports/README.md in c4). Without it, or without the ports it
# links with (ports/ncurses, glib and pcre2), c4 builds everything else, and
# test-mc says it was skipped.

# mc is upstream's units (c4/units.txt), compiled by c4lc against C4IX's libc,
# glib's and ncurses's headers, with a config.h written by hand (c4/include,
# c4/README.md), and linked by c4-images.sh: /bin/mc, and mcedit, mcview and
# mcdiff by its name. Twice: .mc/32 for the 32-bit disk and .mc/64 for c4pc's
# 64-bit one, which takes the objects from there (c4-images.sh c4ix64); with
# c4's PORTS_LP64=1, .mc/lp64 instead of .mc/64, the units -mlp64 (a 4-byte
# int, c4's plan-lp64 L8c), which that disk links with the LP64 glib, PCRE2,
# libiconv, libncurses and libc.
MCP       := ports/mc
ifneq ($(and $(wildcard ports/ncurses/c4.mk),$(wildcard ports/glib/c4.mk),$(wildcard ports/pcre2/c4.mk)),)
MC_UNITS  := $(shell cat $(MCP)/c4/units.txt)
MC_HDRS   := $(shell find $(MCP)/c4/include $(MCP)/lib $(MCP)/src -name '*.h') $(wildcard $(MCP)/src/*.inc) \
             $(wildcard ports/glib/c4/include/*.h ports/glib/c4/include/glib/*.h ports/glib/glib/*.h ports/glib/glib/deprecated/*.h) \
             $(wildcard ports/ncurses/c4/include/*.h ports/ncurses/include/*.h) \
             $(wildcard src/c4ix/libc/include/*.h src/c4ix/libc/include/sys/*.h)
MC_INC    := -I $(MCP)/c4/include -I $(MCP) -I $(MCP)/lib -I $(MCP)/src \
             -I ports/glib/c4/include -I ports/glib/c4/include/glib -I ports/glib/glib -I ports/glib \
             -I ports/ncurses/c4/include -I ports/ncurses/include
MC_DEFS   := -D HAVE_CONFIG_H -D _GNU_SOURCE
MC_FLAGS  := -O $(IMG_G) -mfuse -conforming -fno-builtin -c -D __C4IX_UNSIGNED_SIZE_T=2 $(MC_DEFS) $(MC_INC) -I src/c4ix/libc/include
define MC_RULES
.mc/$(1)/%.c4o: $$(MCP)/%.c $$(MC_HDRS) $$(C4LC_LISP) .img_g | $(3)
	@mkdir -p $$(@D)
	$(2) $$(MC_FLAGS) $(4) $$< $$@ > /dev/null
endef
$(eval $(call MC_RULES,32,$(call lc32,-c 400000),$(LC32_BIN),))
$(eval $(call MC_RULES,64,$(call lc64,-c 400000),$(LC64_BIN),))
$(eval $(call MC_RULES,lp64,$(call lc64,-c 400000),$(LC64_BIN),-mlp64))

# Its data as its "make install" has it: .mc/data/share, /usr/share/mc on the
# disk, and .mc/data/etc, /etc/mc (c4/mkdata.sh); and the licences of what is in
# the program
MC_DATA_SRC := $(wildcard $(MCP)/misc/* $(MCP)/misc/skins/*.ini $(MCP)/misc/syntax/* $(MCP)/doc/hlp/* $(MCP)/doc/man/* $(MCP)/c4/etc/*) \
             $(MCP)/src/man2hlp/man2hlp.in $(MCP)/c4/include/mc-version.h
.mc/data.made: $(MCP)/c4/mkdata.sh $(MC_DATA_SRC) $(MCP)/COPYING ports/glib/COPYING ports/pcre2/LICENCE.md
	@mkdir -p .mc/data/share/licences
	sh $(MCP)/c4/mkdata.sh $(MCP) .mc/data
	cp $(MCP)/COPYING .mc/data/share/licences/mc
	cp ports/glib/COPYING .mc/data/share/licences/glib
	cp ports/pcre2/LICENCE.md .mc/data/share/licences/pcre2
	@touch $@
mc-objs: $(MC_UNITS:%.c=.mc/32/%.c4o) .mc/data.made
PORT_OBJS += mc-objs
PHONY += mc-objs
ifeq ($(PORTS_LP64),1)
.c4pc/disk64.tar: $(MC_UNITS:%.c=.mc/lp64/%.c4o) .mc/data.made $(MCP)/c4-images.sh
else
.c4pc/disk64.tar: $(MC_UNITS:%.c=.mc/64/%.c4o) .mc/data.made $(MCP)/c4-images.sh
endif

# ... and by gcc for the host, the reference test-mc holds C4IX's to: 32-bit,
# as c4 is, with the same config.h, and glib, PCRE2 and ncurses built the same
# way. Its data is C4IX's, where that is here. (SAVERDIR: where the Linux
# console's screen saver would be, which is not built.)
MC_HOSTCC := gcc -m32 -O1 -w -pthread -fno-pie -no-pie $(MC_DEFS) -D 'SAVERDIR="/nonexistent"' -D 'DATADIR="$(CURDIR)/.mc/data/share/"' -D 'SYSCONFDIR="$(CURDIR)/.mc/data/etc/"' $(MC_INC)
.mc/host/%.o: $(MCP)/%.c $(MC_HDRS)
	@mkdir -p $(@D)
	$(MC_HOSTCC) -c $< -o $@
.mc/host/mc: $(MC_UNITS:%.c=.mc/host/%.o) .glib/host/libglib.a .pcre2/host/libpcre2.a .ncurses/host/libncurses.a
	$(MC_HOSTCC) -o $@ $^ -lutil -lm
mc-host: .mc/host/mc .mc/data.made
PHONY += mc-host

# test-mc: c4/tests/test-mc.mjs (c4/tests/README.md)
test-mc: mc-host ncurses-terminfo c4bb-images c4pc-host c4pc-host64w .c4pc/disk64.tar
	node $(MCP)/c4/tests/test-mc.mjs
PORT_TESTS += test-mc
PHONY += test-mc
endif
