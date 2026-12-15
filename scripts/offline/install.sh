#!/bin/sh
# paas-ui offline installer (made by scripts/make-offline-installer.sh). As root, in the unpacked package:
#   sh install.sh plan        what would happen, nothing changes
#   sh install.sh             keep your changes, back up, install, check (undone by itself when the check fails)
#   sh install.sh check | rollback | resume | --help
# README.txt in this folder and docs/OFFLINE-INSTALL.md have the whole procedure.
HERE=$(cd "$(dirname "$0")" && pwd)
command -v python3 >/dev/null 2>&1 || { echo "install: python3 is needed (RHEL / Rocky 9 has it: dnf install python3)"; exit 1; }
exec python3 "$HERE/paas_offline.py" "$@"
