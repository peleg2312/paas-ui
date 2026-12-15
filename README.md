# paas-ui upgrade: c9f680b -> 7cdc940 (small package, 24 MB)

Only for a VM that runs paas-ui **c9f680b** (installed with the offline installer); any other VM is refused.
It holds only what changed since c9f680b; the rest comes from the c9f680b copy on the VM.

Download: [paas-ui-offline-7cdc940-from-c9f680b.tar](https://github.com/peleg2312/paas-ui/raw/offline-update-7cdc940-from-c9f680b/paas-ui-offline-7cdc940-from-c9f680b.tar) and
[paas-ui-offline-7cdc940-from-c9f680b.tar.sha256](https://github.com/peleg2312/paas-ui/raw/offline-update-7cdc940-from-c9f680b/paas-ui-offline-7cdc940-from-c9f680b.tar.sha256)

On the VM, as root, in the folder with both files:

```
sha256sum -c paas-ui-offline-7cdc940-from-c9f680b.tar.sha256
tar -xf paas-ui-offline-7cdc940-from-c9f680b.tar && cd paas-ui-offline-7cdc940-from-c9f680b
sh install.sh plan
sh install.sh --yes
```

If it stops on conflicts, run it again with `--take-new` (your versions are kept in .offline/yours/).
Back to c9f680b: `sh install.sh rollback`. Full procedure: docs/OFFLINE-INSTALL.md on main.
