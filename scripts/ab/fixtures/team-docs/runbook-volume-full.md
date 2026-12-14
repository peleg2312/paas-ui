# Runbook: volume full

1. Confirm in monitoring which volume and how full (used %, trend over the last hours).
2. Check the CMDB owner and tell them.
3. Grow the volume (nasctl volume grow <cluster> <volume> <size>) when the aggregate has room. This is the default fix.
4. Never delete snapshots to make room without written approval of the owner: they are the restore points.
   The brain guard blocks `nasctl snapshot delete` for that reason.
5. If the volume went offline because it was full, grow it first, then bring it online.
