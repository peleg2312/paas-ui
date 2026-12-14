# run as the person: sample reports, schedules, memory notes, docs
set -u
H=$HOME
python3 $(dirname "$0")/chats.py $H
mkdir -p $H/reports/scheduled $H/.claude/paas-schedule $H/.claude/brain
cat > $H/reports/nas-capacity-december.md <<'R'
# NAS capacity, December 2026

| Cluster | Used | Free | Growth / month | Full in |
|---|---|---|---|---|
| isilon-tlv-01 | 71% (1.42 PB) | 0.58 PB | +2.1% | 14 months |
| isilon-hfa-02 | 64% (0.96 PB) | 0.54 PB | +1.4% | 25 months |
| vast-prod | 58% (2.3 PB) | 1.7 PB | +3.0% | 14 months |

**Finding:** no cluster needs capacity before Q4 2027. The fastest growth is the `/ifs/data/media` tree on tlv-01 (+11 TB a month).
R
cat > $H/reports/backup-weekly-2026-50.md <<'R'
# Backup weekly, week 50

- 1,486 jobs, 99.2% succeeded (week 49: 98.7%).
- 12 failures, 9 of them on 3 clients (sql-prd-07, fs-hfa-arch, vm-test-112).
- Every protected system met its RPO except sql-prd-07 (26 h, target 24 h).
- Restore drill: HR database restored to test in 38 min, checks passed.
R
cat > $H/reports/san-latency-pmax-0571.html <<'R'
<!doctype html><meta charset=utf-8><title>PMAX-0571 latency</title><body style="font-family:sans-serif;max-width:720px;margin:24px auto"><h1>PMAX-0571 read latency, 13 Dec</h1><p>Peak 2.9 ms at 03:20 (normal 0.4 ms), caused by the weekly DWH backup on SG_ORA_DWH.</p><table border=1 cellpadding=6><tr><th>Time</th><th>Read ms</th><th>MB/s</th></tr><tr><td>02:50</td><td>0.4</td><td>820</td></tr><tr><td>03:20</td><td>2.9</td><td>3,410</td></tr><tr><td>03:45</td><td>0.5</td><td>900</td></tr></table></body>
R
cat > $H/reports/scheduled/nas-morning-check-2026-12-14-0700.md <<'R'
# NAS morning check

_14/12/2026, 07:00:04 · scheduled · finished in 84 s · prompt: /nas-morning-check_

All 3 clusters healthy except isilon-hfa-02: node 4, drive bay 11 SMARTFAIL since 05:12. Replication 21/21 in sync.
R
cat > $H/reports/scheduled/backup-morning-check-2026-12-14-0715.md <<'R'
# Backup morning check

_14/12/2026, 07:15:02 · scheduled · finished in 112 s · prompt: /backup-morning-check_

3 failed jobs overnight (sql-prd-07, fs-hfa-arch, vm-test-112). DDB disk on ma-hfa-02 at 94%: clean up before 20:00.
R
cat > $H/.claude/paas-schedule/jobs.json <<'J'
{"jobs": [
 {"id":"j1","name":"NAS morning check","prompt":"/nas-morning-check","folder":"~/chats","repeat":"weekdays","time":"07:00","day":0,"enabled":true,"lastSlot":"2026-12-14T05:00:00.000Z",
  "runs":[{"at":"2026-12-14T05:00:04.000Z","why":"scheduled","ok":true,"seconds":84,"report":"nas-morning-check-2026-12-14-0700.md","session":null}]},
 {"id":"j2","name":"Backup morning check","prompt":"/backup-morning-check","folder":"~/chats","repeat":"weekdays","time":"07:15","day":0,"enabled":true,"lastSlot":"2026-12-14T05:15:00.000Z",
  "runs":[{"at":"2026-12-14T05:15:02.000Z","why":"scheduled","ok":true,"seconds":112,"report":"backup-morning-check-2026-12-14-0715.md","session":null}]},
 {"id":"j3","name":"Weekly backup report","prompt":"Write the weekly backup report for last week: jobs, failures, RPO, restore drills. Save it to ~/reports.","folder":"~/chats","repeat":"weekly","time":"08:00","day":0,"enabled":true,"runs":[]},
 {"id":"j4","name":"SAN capacity forecast","prompt":"Capacity forecast for every PowerMax and PowerFlex system, 12 months ahead.","folder":"~/chats","repeat":"weekly","time":"09:00","day":1,"enabled":false,"runs":[]}
]}
J
[ -s $H/.claude/brain/notes.md ] && grep -q isilon $H/.claude/brain/notes.md || cat >> $H/.claude/brain/notes.md <<'R'
- isilon-hfa-02 node 4 had a drive SMARTFAIL on 14 Dec; Dell case 0198-2231 opened.
- The finance share ACL is read-only for analyst groups on purpose (audit folder); ask the data owner before changing it.
- Weekly DWH backup runs Sunday 03:00 and raises PMAX-0571 latency; expected.
- Commvault DDB disk on ma-hfa-02 fills up around 95%: run the pruning job first.
R
echo seeded $H
