# writes sample Claude Code chat logs for one person into ~/.claude/projects/<chats dir>/
import json, os, sys, uuid, datetime as dt, random
home = sys.argv[1]; random.seed(home)
proj = os.path.join(home, '.claude', 'projects', home.replace('/', '-') + '-chats')
os.makedirs(proj, exist_ok=True); os.makedirs(os.path.join(home, 'chats'), exist_ok=True)
now = dt.datetime(2026, 12, 14, 15, 30, tzinfo=dt.timezone.utc)
CHATS = [
 (0.2, "Morning check for the NAS clusters", [
  ("/nas-morning-check", "Morning check, 14 Dec, 3 clusters:\n\n| Cluster | Health | Capacity | Replication |\n|---|---|---|---|\n| isilon-tlv-01 | OK | 71% | 12/12 in sync |\n| isilon-hfa-02 | **1 node degraded** (node 4, drive bay 11) | 64% | 9/9 in sync |\n| vast-prod | OK | 58% | n/a |\n\nOne thing needs you today: drive 11 on node 4 in isilon-hfa-02 is SMARTFAIL since 05:12. A replacement is not urgent (the pool has spare capacity) but open a ticket with Dell today.\n\nSource: `isi status`, `isi sync policies list` output you pasted, and the PowerScale 9.7 admin guide, page 412.")]),
 (1.5, "Why is the finance share read-only for the new group?", [
  ("Users in FIN-Analysts-2027 can open \\\\fs01\\finance but cannot save. Here is `isi smb shares view finance` and the ACL.", "The share permission is fine (Full Control for Everyone); the block is the file-system ACL. `FIN-Analysts-2027` is in the ACL with **read + execute** only, inherited from `/ifs/data/finance`.\n\nTo give them modify on the share root and below, the change is (I have not run it):\n\n```\nchmod +a group \"CORP\\FIN-Analysts-2027\" allow dir_gen_write,file_gen_write,dir_gen_read,file_gen_read,object_inherit,container_inherit /ifs/data/finance\n```\n\nCheck with the finance data owner first: the other analyst groups have the same read-only entry on purpose (audit folder).")]),
 (4, "Commvault jobs that failed overnight", [
  ("/commvault-job-check last night", "3 of 212 backup jobs failed between 20:00 and 06:00 (CommCell env1):\n\n1. **sql-prd-07** `FULL` - error 19:1131 (VSS writer timeout). Second failure in a row: the next run is tonight 22:00.\n2. **fs-hfa-arch** `INCR` - the media agent ran out of space on the DDB disk (94%).\n3. **vm-test-112** - VM deleted in vCenter on 12 Dec; remove it from the subclient.\n\nThe RPO is met for everything else. Suggested order: the DDB disk first (it will fail more jobs tonight), then SQL.")]),
 (9, "Plan a restore drill for the HR database", [
  ("/restore-plan HR database, restore to the test cluster", "Restore drill plan, HR (sql-prd-03 / HRDB):\n\n1. Pick the restore point: last full 13 Dec 22:00 + logs to 14 Dec 06:00.\n2. Destination: sql-tst-01, instance TEST, database `HRDB_DRILL` (no overwrite of anything live).\n3. Run it from Commvault (Restore > Out of place). Expected time: 40 min for 310 GB.\n4. Check: row counts of 5 tables against production, DBCC CHECKDB.\n5. Drop `HRDB_DRILL` and write the result in knowledge/incidents.\n\nNothing here changes production. Book a slot with the HR app owner (Mon-Thu after 16:00).")]),
 (26, "PowerMax response time spike on Sunday", [
  ("Why did response time on PMAX-0571 go up on Sunday 03:00?", "Read latency on PMAX-0571 went from 0.4 ms to 2.9 ms between 02:55 and 03:40 on Sunday. In the same window:\n\n- Storage group `SG_ORA_DWH` did 4x its usual read throughput (a full table scan or an RMAN backup).\n- No component faults; front-end ports at 61% at the peak.\n\nIt matches the weekly DWH backup (Sunday 03:00 in the backup calendar). Nothing is broken; if it matters, move the backup or give `SG_ORA_DWH` a host I/O limit.\n\nSource: powermax MCP, performance for 13 Dec 02:00-05:00.")]),
 (50, "Turn these notes into a short runbook", [
  ("Turn these notes into a runbook: add LUN to ESXi cluster, rescan, create datastore, check multipathing", "## Runbook: new datastore on an ESXi cluster\n\n1. **Create and map the volume** on the array to the cluster's host group (not to single hosts).\n2. **Rescan** every host: `esxcli storage core adapter rescan --all`.\n3. **Check paths** on each host: `esxcli storage nmp device list -d <naa>`, expect 4 active paths, PSP Round Robin.\n4. **Create the datastore** (VMFS 6) from one host, then confirm all hosts see it.\n5. **Record** the naa, size and owner in the CMDB.\n\nRollback: unmount on every host, detach the device, then unmap on the array.")]),
]
def ts(h): return (now - dt.timedelta(hours=h)).isoformat().replace('+00:00', 'Z')
for age, title, turns in CHATS:
    sid = str(uuid.uuid4()); parent = None; lines = []; t = age
    for q, a in turns:
        u = str(uuid.uuid4())
        lines.append({"parentUuid": parent, "isSidechain": False, "userType": "external", "cwd": f"{home}/chats", "sessionId": sid, "version": "2.1.0", "type": "user", "message": {"role": "user", "content": q}, "uuid": u, "timestamp": ts(t)})
        t -= 0.01; a_id = str(uuid.uuid4())
        lines.append({"parentUuid": u, "isSidechain": False, "userType": "external", "cwd": f"{home}/chats", "sessionId": sid, "version": "2.1.0", "type": "assistant",
          "message": {"id": "msg_" + uuid.uuid4().hex[:24], "type": "message", "role": "assistant", "model": "claude-opus-4-5", "content": [{"type": "text", "text": a}], "stop_reason": "end_turn",
                      "usage": {"input_tokens": random.randint(800, 3000), "cache_creation_input_tokens": random.randint(2000, 9000), "cache_read_input_tokens": random.randint(20000, 90000), "output_tokens": random.randint(300, 1400)}},
          "uuid": a_id, "timestamp": ts(t)})
        parent = a_id
    lines.append({"type": "summary", "summary": title, "leafUuid": parent})
    p = os.path.join(proj, sid + '.jsonl')
    open(p, 'w').write('\n'.join(json.dumps(x) for x in lines) + '\n')
    m = (now - dt.timedelta(hours=age)).timestamp(); os.utime(p, (m, m))
print('chats', len(CHATS), proj)
