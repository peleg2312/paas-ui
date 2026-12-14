# Escalation (storage, backup, block)

## NAS and block incidents

Sev1 (data unavailable): page storage-oncall, open a STOR ticket, post in #storage-incidents.
Sev2 (degraded, e.g. a path down, a volume over 95%): STOR ticket, handle in business hours unless it grows.

## Flashback (backup) failures

A single failed nightly backup: STOR ticket, rerun the job in the morning window.
After 2 consecutive failed backups of a prod host, page the backup on-call through the pager alias
fb-oncall-prod (not the general storage-oncall), and tell the application owner from the CMDB.
Weekly full backups that fail are always paged to fb-oncall-prod.

## Vendor support

NAS: open a case with priority matching the Sev; block arrays: phone home is on, call support for Sev1 only.
