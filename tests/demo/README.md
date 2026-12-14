# Demo data

Sample chats, reports, schedules, memory notes and docs, so a fresh install looks like one in use (for demos and
screenshots). Run as the person, after `paas-user add`:

    runuser -u alice -- bash -lc 'bash /path/to/paas-ui/tests/demo/user.sh; bash /path/to/paas-ui/tests/demo/docs.sh'

Then restart their UI (`systemctl restart paas-ui@alice`) so the Schedule tab reloads its jobs. All content is made up.
