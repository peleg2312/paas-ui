# Runbook: multipath degraded

Every LUN must have 4 active paths (2 HBAs x 2 targets). A LUN with fewer active paths is degraded.
Check the host's paths in the block tools, then the switch ports (netbox) for the failed HBA.
Do not destroy or remap LUNs during an incident; unmapping an unused LUN from a host is fine
(blockctl lun unmap <lun> <host>). `blockctl lun destroy` is blocked by the brain guard.
