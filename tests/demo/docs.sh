I=$HOME/.claude/brain/inbox
mkdir -p $I/team/runbooks $I/dell/powerscale $I/commvault/backup
cat > $I/team/runbooks/new-nfs-export.md <<'R'
# Runbook: new NFS export on PowerScale
1. Create the directory under the access zone base path, owner and group from the request.
2. `isi nfs exports create /ifs/data/<path> --zone <zone> --clients <subnet> --read-write-clients <hosts>`.
3. Map root to nobody unless the request says otherwise (`--map-root nobody`).
4. Test the mount from one client, then close the ticket with the export ID.
R
cat > $I/team/runbooks/esxi-new-datastore.md <<'R'
# Runbook: new datastore on an ESXi cluster
Map the volume to the cluster's host group, rescan every host, check 4 active paths with Round Robin, create VMFS 6 from one host, record the naa in the CMDB.
R
cat > $I/dell/powerscale/smartconnect-notes.md <<'R'
# SmartConnect notes
SmartConnect zones per access zone: tlv-nfs (round robin), tlv-smb (connection count). The DNS delegation lives on the AD DNS servers. Failover IP pools use dynamic allocation for NFS only.
R
cat > $I/commvault/backup/rpo-targets.md <<'R'
# RPO targets
Tier 1 (SQL, Oracle production): 24 h full + 15 min logs. Tier 2 (file servers): 24 h. Tier 3 (test VMs): 7 days. A missed RPO opens a P3 ticket automatically.
R
cat > $I/team/onboarding-storage-team.md <<'R'
# Onboarding: storage team
Access you need on day one: the PowerScale and PowerMax read-only roles, Commvault viewer, the storage-team GitLab group. Ask your lead to add you to the on-call rotation after 4 weeks.
R
add-docs 2>&1 | tail -3
