#!/bin/sh
# PreToolUse (Bash) hook for ab-engines' throwaway HOME: rtk's own Claude Code hook, as paas-kit's rtk-pre runs it
# (rtk on PATH, the kit's exclude list in $AB_RTK_CONFIG/rtk/config.toml). The rtk=off arms leave this hook out.
export XDG_CONFIG_HOME=${AB_RTK_CONFIG:-$HOME/.config} RTK_TELEMETRY_DISABLED=1 RTK_SUPPRESS_HOOK_WARNING=1
rtk hook claude 2>/dev/null
exit 0
