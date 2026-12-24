/* config.h -- Midnight Commander's, for C4IX, by hand: what configure would
 * find in C4IX's libc (c4's src/c4ix/libc), with
 *   --with-screen=ncurses --with-search-engine=glib --without-x
 *   --without-gpm-mouse --disable-nls --disable-vfs-ftp --disable-vfs-sftp
 *   --disable-vfs-shell --disable-vfs-extfs
 * gcc -m32 builds the reference of test-mc with it too. */
#ifndef MC_C4_CONFIG_H
#define MC_C4_CONFIG_H 1

#define PACKAGE "mc"
#define PACKAGE_NAME "GNU Midnight Commander"
#define PACKAGE_BUGREPORT "https://github.com/andrakis/c4-mc"

/* what is in it */
#define HAVE_NCURSES 1
#define USE_NCURSES 1
#define NCURSES_LIB_DISPLAYNAME "ncurses"
#define SEARCH_TYPE_GLIB 1
#define HAVE_CHARSET 1
#define ENABLE_SUBSHELL 1
#define ENABLE_BACKGROUND 1
#define ENABLE_VFS 1
#define ENABLE_VFS_CPIO 1
#define ENABLE_VFS_SFS 1
#define ENABLE_VFS_TAR 1
#define USE_INTERNAL_EDIT 1
#define USE_DIFF_VIEW 1
#define HAVE_ESCDELAY 1
#define HAVE_RESIZETERM 1
#define NCURSES_WIDECHAR 0             /* C4IX's ncurses is the narrow one: no shadows under dialogs */

/* where its files are: /etc/mc, /usr/share/mc */
#ifndef DATADIR
#define DATADIR "/usr/share/mc/"
#endif
#ifndef SYSCONFDIR
#define SYSCONFDIR "/etc/mc/"
#endif
#define LIBEXECDIR "/usr/lib/mc/"
#define EXTHELPERSDIR "/usr/lib/mc/ext.d/"
#define LOCALEDIR "/usr/share/locale"
#define MC_USERCONF_DIR "mc"

/* what libc has */
#include <stdbool.h>               /* (tar's gnulib takes C23's bool for granted) */
#define HAVE_STRING_H 1
#define HAVE_LIMITS_H 1
#define HAVE_UTIME_H 1
#define HAVE_FCNTL_H 1
#define HAVE_UNISTD_H 1
#define HAVE_ARPA_INET_H 1
#define HAVE_PTY_H 1
#define HAVE_SYS_IOCTL_H 1
#define HAVE_SYS_PARAM_H 1
#define HAVE_SYS_SELECT_H 1
#define HAVE_SYS_STATVFS_H 1
#define MAJOR_IN_SYSMACROS 1
#define HAVE_GRANTPT 1
#define HAVE_OPENPTY 1
#define HAVE_POSIX_OPENPT 1
#define HAVE_REALPATH 1
#define HAVE_SETLOCALE 1
#define HAVE_STRCASECMP 1
#define HAVE_STRNCASECMP 1
#define HAVE_STRVERSCMP 1
#define HAVE_UTIMENSAT 1
#define HAVE_SOCKLEN_T 1
#define HAVE_SIGHANDLER_T 1
#define HAVE_STRUCT_DIRENT_D_TYPE 1
#define HAVE_STRUCT_STAT_ST_BLKSIZE 1
#define HAVE_STRUCT_STAT_ST_BLOCKS 1
#define HAVE_STRUCT_STAT_ST_RDEV 1
#define HAVE_STRUCT_STAT_ST_MTIM 1
#define HAVE_S_ISBLK 1
#define HAVE_S_ISCHR 1
#define HAVE_S_ISDIR 1
#define HAVE_S_ISFIFO 1
#define HAVE_S_ISLNK 1
#define HAVE_S_ISREG 1
#define HAVE_S_ISSOCK 1
#define SIG_ATOMIC_VOLATILE_T sig_atomic_t
typedef unsigned int major_t, minor_t;   /* as configure has them where there are none */
#define PROMOTED_MODE_T int
#if defined (__c4_word__) && __c4_word__ == 8
#define SIZEOF_LONG 8
#define SIZEOF_OFF_T 8
#else
#define SIZEOF_LONG 4
#define SIZEOF_OFF_T 8          /* off_t is a long long at 32 bits (plan-2gb A4) */
#endif
#define SIZEOF_UINTMAX_T 8

/* the disks and their room: /proc/mounts (mntent.h) and statvfs */
#define HAVE_INFOMOUNT_LIST 1
#define HAVE_INFOMOUNT 1
#define MOUNTED_GETMNTENT1 1
#define HAVE_SETMNTENT 1
#define HAVE_ENDMNTENT 1
#define HAVE_HASMNTOPT 1
#define USE_STATVFS 1
#define STAT_STATVFS 1

#endif
