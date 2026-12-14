# Volume standards (storage team)

Last reviewed 2026-09. Owner: storage team lead.

## Sizing and autosize

Every new volume gets autosize on (grow mode), maximum 150% of the requested size. Thin provisioning is the
default; tier1 business services may ask for space guarantee "volume".

## Snapshot reserve

Snapshot reserve by workload: general file shares 10%, home directories 10%, VMware NFS datastores 5%,
SAP data volumes 15%. Prod Oracle data volumes (vol_oradata_*) keep a snapshot reserve of 20% because of the
hourly archive-log snapshots; dev and test Oracle volumes use 10%.

## Monitoring thresholds

Volume used warning at 85%, critical at 95%. Inode warning at 80%. The thresholds live in
monitoring/thresholds.yml in the storage-config repo; changes go through review.

## Naming

vol_<app>_<env><n>, e.g. vol_git_prod1. SVM per application: svm_<cluster>_<app>.
