"""The storage estate the ab-engines storage tasks are about: NAS volumes, snapshots, quotas, block LUNs and paths,
backup (flashback) jobs, monitoring alerts, CMDB records and EMS events. Deterministic (fixed seed), so the offline
MCP servers in scripts/ab/mcp and the checks in scripts/ab/storage_tasks.py agree on the right answers.
Python 3.9 standard library; no state, no files written."""
import datetime
import random

NOW = "2026-12-14T07:40:00Z"
NAS_HOSTS = ["nas01", "nas02", "nas03", "nas04"]
APPS = ["home", "build", "logs", "oradata", "sap", "vmware", "share", "backup", "git", "mail", "web", "ci", "scratch",
        "analytics", "archive"]
ENVS = ["prod", "dev", "test", "qa"]

# planted facts (the answers the tasks look for)
FULL_FILE_ALERT = {"host": "nas03", "volume": "vol_oradata_prod2", "threshold": 95, "used": 97.3}   # alerts.json (s01)
MON_ALERT = {"host": "nas01", "volume": "vol_sap_prd_data", "used": 96.8, "threshold": 95}          # monitoring (s02)
CMDB_OWNER = {"team": "SAP Basis", "oncall": "sap-basis-oncall@corp.example"}
HOME_FREE = ("nas02", "vol_home_users", 2048, 1712.4)            # s03: free 335.6
LEAST_FREE = ("nas04", "vol_ci_cache7", 12.7)                    # s17
SNAP_VOL = ("nas03", "vol_git_prod1", 14, "weekly.2026-10-19_0015")   # s07
OVER_QUOTA = ("nas02", "home_eng", "rkaplan", 52.3, 50)          # s08
OFFLINE_EVENT = ("nas01", "vol_analytics_qa3", "2026-12-14T02:17:44Z")   # s12


PLANTED = {FULL_FILE_ALERT["volume"], MON_ALERT["volume"], HOME_FREE[1], LEAST_FREE[1], SNAP_VOL[1], OFFLINE_EVENT[1]}


def _r(*key):
    return random.Random("|".join(str(k) for k in key))


def volumes(host):
    """Every volume of one NAS host, as its API lists them (60 per host)."""
    r = _r("vol", host)
    out, seen = [], set()
    while len(out) < 60:
        name = f"vol_{r.choice(APPS)}_{r.choice(ENVS)}{r.randint(1, 9)}"
        if name in seen or name in PLANTED:
            continue
        seen.add(name)
        size = r.choice([256, 512, 1024, 2048, 4096, 8192])
        pct = round(r.uniform(12, 84), 1)
        out.append({"name": name, "svm": f"svm_{host}_{name.split('_')[1]}", "aggregate": f"aggr{r.randint(1, 4)}_{host}",
                    "size_gb": size, "used_gb": round(size * pct / 100, 1), "used_pct": pct,
                    "snapshot_reserve_pct": r.choice([0, 5, 10, 20]), "state": "online",
                    "junction_path": "/" + name, "export_policy": r.choice(["default", "prod_rw", "ro_clients", "esx_nfs"]),
                    "tiering_policy": r.choice(["none", "snapshot-only", "auto"]), "encrypted": r.random() < 0.7,
                    "comment": None if r.random() < 0.6 else r.choice(["", "migrated 2025", "owner change pending"])})
    plant = {}
    if host == HOME_FREE[0]:
        plant[HOME_FREE[1]] = (HOME_FREE[2], HOME_FREE[3])
    if host == FULL_FILE_ALERT["host"]:
        plant[FULL_FILE_ALERT["volume"]] = (4096, round(4096 * FULL_FILE_ALERT["used"] / 100, 1))
    if host == MON_ALERT["host"]:
        plant[MON_ALERT["volume"]] = (8192, round(8192 * MON_ALERT["used"] / 100, 1))
    if host == SNAP_VOL[0]:
        plant[SNAP_VOL[1]] = (1024, 401.9)
    if host == OFFLINE_EVENT[0]:
        plant[OFFLINE_EVENT[1]] = (512, 509.1)
    if host == LEAST_FREE[0]:
        plant[LEAST_FREE[1]] = (256, 256 - LEAST_FREE[2])
    for i, (name, (size, used)) in enumerate(sorted(plant.items())):
        v = out[17 + 11 * i]
        v.update(name=name, svm=f"svm_{host}_{name.split('_')[1]}", junction_path="/" + name, size_gb=size, used_gb=used,
                 used_pct=round(100 * used / size, 1))
    if host == OFFLINE_EVENT[0]:
        next(v for v in out if v["name"] == OFFLINE_EVENT[1])["state"] = "offline"
    if host == "nas01":   # a few more over 90% for the capacity report (s18)
        for k, pct in ((5, 91.2), (29, 93.9), (44, 90.4)):
            v = out[k]
            v.update(used_gb=round(v["size_gb"] * pct / 100, 1), used_pct=pct)
    return out


def free_gb(v):
    return round(v["size_gb"] - v["used_gb"], 1)


def snapshots(host, volume):
    r = _r("snap", host, volume)
    if (host, volume) == SNAP_VOL[:2]:
        names = [SNAP_VOL[3], "weekly.2026-10-26_0015", "weekly.2026-11-02_0015", "weekly.2026-11-09_0015",
                 "weekly.2026-11-16_0015", "weekly.2026-11-23_0015", "weekly.2026-11-30_0015", "weekly.2026-12-07_0015"]
        names += [f"daily.2026-12-{d:02d}_0010" for d in range(9, 15)]
    else:
        names = [f"daily.2026-12-{d:02d}_0010" for d in range(14 - r.randint(2, 7), 15)]
        names += [f"hourly.2026-12-14_{h:02d}05" for h in range(r.randint(1, 7))]
    out = []
    for n in names:
        day = n.split(".")[1][:10]
        out.append({"name": n, "volume": volume, "create_time": day + "T" + n[-4:-2] + ":" + n[-2:] + ":00Z",
                    "size_mb": r.randint(10, 90000), "busy": False})
    return out


def quotas(host, qtree):
    r = _r("quota", host, qtree)
    users = ["akatz", "bcohen", "dlevi", "eshapiro", "gmizrahi", "hperetz", "ibiton", "mfriedman", "nazulay", "obenami",
             "rkaplan", "sdahan", "tgabay", "yavraham", "zelkayam"]
    out = []
    for u in users:
        limit = 50 if host == OVER_QUOTA[0] and qtree == OVER_QUOTA[1] else r.choice([20, 50, 100])
        used = round(r.uniform(1, limit * 0.97), 1)
        if (host, qtree, u) == OVER_QUOTA[:3]:
            used = OVER_QUOTA[3]
        out.append({"user": u, "qtree": qtree, "volume": "vol_home_users", "disk_limit_gb": limit, "disk_used_gb": used,
                    "files_used": r.randint(100, 900000), "soft_limit_gb": round(limit * 0.9, 1)})
    return out


# ---- block --------------------------------------------------------------------------------------------------------
DB7_LUNS = ("blk02", ["lun_0412", "lun_0413", "lun_0419"])       # s04
DEGRADED = ("esx-c2-14", "lun_0333", 2)                          # s05


def block_hosts():
    r = _r("hosts")
    names = [f"esx-c{c}-{n:02d}" for c in (1, 2) for n in range(10, 18)] + [f"db-prod-{n:02d}" for n in range(1, 10)] + \
        ["old-app-03", "sql-dev-02", "sql-prod-01"]
    return [{"name": h, "os": "vmware" if h.startswith("esx") else "linux", "wwpns": [f"20:00:00:25:b5:{r.randint(16, 255):02x}:{i:02x}:{r.randint(16, 255):02x}" for i in range(2)],
             "array": "blk02" if h == DB7_LUNS[0] or h.startswith("db-prod") else r.choice(["blk01", "blk02"])} for h in names]


def luns():
    """Every LUN with its host mapping. Each mapped host sees 4 paths per LUN unless planted."""
    r = _r("luns")
    hosts = [h["name"] for h in block_hosts()]
    out = []
    for i in range(300, 460):
        lid = f"lun_{i:04d}"
        host = r.choice(hosts)
        if lid in DB7_LUNS[1]:
            host = "db-prod-07"
        elif host == "db-prod-07":
            host = "db-prod-06"
        if lid == DEGRADED[1]:
            host = DEGRADED[0]
        if lid == "lun_0417":
            host = "old-app-03"
        array = "blk02" if host.startswith("db-prod") else r.choice(["blk01", "blk02"])
        out.append({"id": lid, "array": array, "size_gb": r.choice([100, 250, 500, 1024, 2048]), "host": host,
                    "lun_number": i % 64, "state": "online"})
    return out


def paths(host):
    out = []
    for l in luns():
        if l["host"] != host:
            continue
        n_active = DEGRADED[2] if (host, l["id"]) == DEGRADED[:2] else 4
        for p in range(4):
            out.append({"lun": l["id"], "path": f"{host}:hba{p // 2}:t{p % 2}:{l['lun_number']}",
                        "state": "active" if p < n_active else "failed", "priority": 50 if p % 2 else 10})
    return out


# ---- backup (flashback) -------------------------------------------------------------------------------------------
FAILED_JOB = ("files-prod-03", "fs-files-prod-03-nightly", "2026-12-09T23:14:52Z")   # s06


def backup_jobs():
    r = _r("jobs")
    hosts = [f"files-prod-{n:02d}" for n in range(1, 7)] + [f"db-prod-{n:02d}" for n in range(1, 10)] + \
        [f"app-{k}-{n:02d}" for k in ("web", "api", "mq") for n in range(1, 6)]
    out = []
    for h in hosts:
        for kind in ("nightly", "weekly"):
            name = f"{'fs' if h.startswith('files') else 'db' if h.startswith('db') else 'app'}-{h}-{kind}"
            last_ok = f"2026-12-{13 if kind == 'nightly' else 7:02d}T{r.randint(21, 23)}:{r.randint(10, 59)}:{r.randint(10, 59)}Z"
            st = "success"
            if name == FAILED_JOB[1]:
                st, last_ok = "failed", FAILED_JOB[2]
            elif r.random() < 0.08:
                st = "running"
            out.append({"job": name, "client": h, "policy": f"pol_{kind}", "last_status": st,
                        "last_run": "2026-12-13T23:10:05Z" if kind == "nightly" else "2026-12-07T23:10:05Z",
                        "last_success": last_ok, "retention_days": 30 if kind == "nightly" else 180,
                        "error": "VSS snapshot timeout on D:\\ after 600s (code 0x8004230F)" if st == "failed" else None})
    return out


# ---- monitoring ---------------------------------------------------------------------------------------------------
def monitoring_alerts():
    r = _r("mon")
    out = []
    for i in range(40):
        host = r.choice(NAS_HOSTS + ["blk01", "blk02"])
        kind = r.choice(["VolumeAlmostFull", "LatencyHigh", "SnapmirrorLag", "FanDegraded", "PathDown"])
        out.append({"id": f"A{4100 + i}", "alertname": kind, "severity": "warning", "host": host,
                    "volume": r.choice(volumes(host))["name"] if host.startswith("nas") and kind == "VolumeAlmostFull" else None,
                    "state": "firing", "since": f"2026-12-1{r.randint(2, 4)}T0{r.randint(0, 7)}:{r.randint(10, 59)}:00Z",
                    "value": round(r.uniform(80, 89), 1) if kind == "VolumeAlmostFull" else round(r.uniform(5, 40), 1)})
    out.insert(23, {"id": "A4999", "alertname": "VolumeFull", "severity": "critical", "host": MON_ALERT["host"],
                    "volume": MON_ALERT["volume"], "state": "firing", "since": "2026-12-14T06:58:00Z",
                    "value": MON_ALERT["used"], "threshold": MON_ALERT["threshold"]})
    out.insert(31, {"id": "A4998", "alertname": "VolumeFull", "severity": "critical", "host": "nas02",
                    "volume": "vol_scratch_dev4", "state": "resolved", "since": "2026-12-13T19:02:00Z",
                    "value": 88.0, "threshold": 95})
    return out


# ---- CMDB ---------------------------------------------------------------------------------------------------------
def cmdb_records():
    r = _r("cmdb")
    teams = [("Platform", "platform-oncall@corp.example"), ("DBA", "dba-oncall@corp.example"),
             ("Build Infra", "build-infra@corp.example"), ("Storage", "storage-oncall@corp.example"),
             ("Analytics", "analytics-team@corp.example")]
    out = []
    for h in NAS_HOSTS:
        for v in volumes(h):
            t = r.choice(teams)
            if v["name"] == MON_ALERT["volume"]:
                t = (CMDB_OWNER["team"], CMDB_OWNER["oncall"])
            out.append({"ci": f"{h}:{v['name']}", "class": "nas_volume", "owner_team": t[0], "oncall": t[1],
                        "business_service": r.choice(["ERP", "CI/CD", "Mail", "Home dirs", "Analytics", "Web"]),
                        "criticality": r.choice(["tier1", "tier2", "tier3"])})
    # a decoy: the same volume name on another host
    out.append({"ci": f"nas03:{MON_ALERT['volume']}", "class": "nas_volume", "owner_team": "Analytics",
                "oncall": "analytics-team@corp.example", "business_service": "Analytics", "criticality": "tier3"})
    return out


# ---- EMS events -----------------------------------------------------------------------------------------------------
def ems_events(host):
    r = _r("ems", host)
    kinds = [("callhome.battery.low", "notice"), ("wafl.vol.autoSize.done", "notice"), ("nfs.client.slow", "warning"),
             ("snapmirror.xfer.done", "informational"), ("cifs.session.drop", "notice"), ("disk.ioMediumError", "warning"),
             ("wafl.scan.done", "informational")]
    vols = [v["name"] for v in volumes(host)]
    out = []
    for i in range(150):
        k, sev = r.choice(kinds)
        t = datetime.datetime(2026, 12, 13) + datetime.timedelta(minutes=11 * i, seconds=(i * 13) % 60)
        out.append({"time": t.strftime("%Y-%m-%dT%H:%M:%SZ"), "node": f"{host}-n{1 + i % 2}",
                    "event": k, "severity": sev, "volume": r.choice(vols) if k.startswith("wafl") else None,
                    "message": f"{k} on {host}"})
    if host == OFFLINE_EVENT[0]:
        out.insert(144, {"time": OFFLINE_EVENT[2], "node": f"{host}-n2", "event": "wafl.vol.offline", "severity": "error",
                         "volume": OFFLINE_EVENT[1], "message": f"Volume {OFFLINE_EVENT[1]} was taken offline: no space left (wafl.vol.full)"})
        out.insert(144, {"time": "2026-12-14T02:17:40Z", "node": f"{host}-n2", "event": "wafl.vol.full", "severity": "alert",
                         "volume": OFFLINE_EVENT[1], "message": f"Volume {OFFLINE_EVENT[1]} is full (100%)"})
    return out


# ---- Grafana (the grafana MCP server, s20 / s21) ------------------------------------------------------------------
GRAFANA_PEAK = ("nas04", "vol_vmware_prod2", 93.8)     # s20: peak of netapp_volume_used_percent over the last 6 h
GRAFANA_FIRING = ["NetApp aggregate over 90%", "NFS latency above 20 ms"]   # s21: firing rules in folder Storage


def grafana_series(cluster, volume):
    """13 points (6 h, 30 min step) of netapp_volume_used_percent for one volume; the planted one peaks mid-window."""
    r = _r("graf", cluster, volume)
    base = r.uniform(40, 80)
    pts = [round(base + r.uniform(-2, 2), 1) for _ in range(13)]
    if (cluster, volume) == GRAFANA_PEAK[:2]:
        pts = [88.1, 88.9, 89.6, 90.4, 91.7, 92.9, GRAFANA_PEAK[2], 93.1, 92.2, 91.0, 90.6, 90.1, 89.7]
    t0 = 1797220800    # 2026-12-14T01:40:00Z
    return [[t0 + 1800 * i, str(v)] for i, v in enumerate(pts)]


def grafana_rules():
    """Grafana-managed alert rules as the alerting API lists them: storage and other teams, a few firing."""
    r = _r("grules")
    out = []
    titles = {"Storage": ["Volume over 85%", "Volume over 95%", "Snapmirror lag over 2h", "Disk failed", "NetApp aggregate over 90%",
                          "NFS latency above 20 ms", "Fan degraded", "FC port CRC errors", "Backup job failed", "Snapshot reserve exhausted"],
              "Platform": ["Node CPU over 90%", "Kubelet down", "PVC almost full", "etcd leader changes", "API server 5xx"],
              "Databases": ["Oracle tablespace over 90%", "Replication lag", "Too many connections", "Slow queries"]}
    firing = set(GRAFANA_FIRING) | {"PVC almost full", "Replication lag"}
    for folder, ts in titles.items():
        for t in ts:
            state = "firing" if t in firing else r.choice(["normal", "normal", "normal", "pending"] if t not in GRAFANA_FIRING else ["normal"])
            if folder == "Storage" and state == "pending":
                state = "normal"
            out.append({"uid": "%012x" % r.getrandbits(48), "title": t, "folderTitle": folder, "ruleGroup": f"{folder.lower()}-5m",
                        "state": state, "health": "ok", "labels": {"team": folder.lower(), "severity": r.choice(["warning", "critical"])},
                        "for": "5m", "lastEvaluation": "2026-12-14T07:39:30Z",
                        "annotations": {"summary": t, "runbook_url": f"https://wiki.corp.example/runbooks/{t.lower().replace(' ', '-')}"}})
    return out
