paas-ui offline installer
=========================

On the VM, as root, in this folder:

  1. sh install.sh plan        shows which version your copy came from, which of your changes are kept, what is merged.
                               Changes nothing.
  2. sh install.sh             builds the new copy with your changes in /opt/paas-ui/releases/<version>, backs up the
                               VM (/var/backups/paas/offline-<time>), installs, checks. A failed check undoes it.
                               Conflicts (a file you and the new version both changed in the same lines): nothing is
                               installed; fix the files it lists, run it again.
  3. sh install.sh check       any time: code, web UI bundle, services and the sign-in page.
     sh install.sh rollback    back to the version before (the old copy is never changed).
     sh install.sh resume      when an install was cut off (ssh dropped, power): it refuses to start over on a half
                               upgraded VM and tells you to run this, or rollback.

Your changes: .offline/your-changes.patch in the new copy (also in the backup folder).
More: docs/OFFLINE-INSTALL.md in the new copy.
