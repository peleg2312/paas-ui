#!/usr/bin/env python3
"""Offline MCP servers the storage tasks do not need, so the tool list looks like a real person's (about 12 servers):
`extra.py NAME` with NAME one of tickets, vcenter, netbox, kubernetes, grafana, ldap. Canned answers.
ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import I, S, schema, serve  # noqa: E402


def canned(kind):
    return lambda a: {"kind": kind, "args": a, "items": [{"id": f"{kind}-{i}", "name": f"{kind} item {i}"} for i in range(3)]}


SERVERS = {
    "tickets": {
        "search_issues": ("Search tickets with a JQL-like query; returns key, summary, status, assignee.", schema({"query": S("query"), "max": I("max results")}, ["query"])),
        "get_issue": ("A ticket with description, comments and links.", schema({"key": S("ticket key, e.g. STOR-1234")}, ["key"])),
        "create_issue": ("Open a ticket in a project.", schema({"project": S("project key"), "summary": S("summary"), "description": S("description")}, ["project", "summary"])),
        "add_comment": ("Comment on a ticket.", schema({"key": S("ticket key"), "body": S("comment")}, ["key", "body"])),
        "transition_issue": ("Move a ticket to another status.", schema({"key": S("ticket key"), "status": S("target status")}, ["key", "status"])),
    },
    "vcenter": {
        "list_vms": ("List virtual machines with power state, host and datastore.", schema({"cluster": S("cluster name")})),
        "get_vm": ("One VM with disks, NICs and snapshots.", schema({"vm": S("VM name")}, ["vm"])),
        "list_datastores": ("Datastores with capacity, free space and backing (NFS / VMFS).", schema({"cluster": S("cluster name")})),
        "list_hosts": ("ESXi hosts with version and connection state.", schema()),
    },
    "netbox": {
        "get_device": ("A device with site, rack, interfaces and IPs.", schema({"name": S("device name")}, ["name"])),
        "list_interfaces": ("Interfaces of a device with speed, VLAN and connected peer.", schema({"device": S("device name")}, ["device"])),
        "search_ip": ("Find an IP address or prefix.", schema({"q": S("address or prefix")}, ["q"])),
    },
    "kubernetes": {
        "list_pods": ("Pods in a namespace with phase, restarts and node.", schema({"namespace": S("namespace")}, ["namespace"])),
        "get_pvc": ("A PersistentVolumeClaim with its storage class and bound volume.", schema({"namespace": S("namespace"), "name": S("PVC name")}, ["namespace", "name"])),
        "list_storageclasses": ("Storage classes and their provisioners (Trident, Pure CSI).", schema()),
        "get_events": ("Events of a namespace.", schema({"namespace": S("namespace")}, ["namespace"])),
    },
    "grafana": {
        "search_dashboards": ("Find dashboards by title.", schema({"query": S("title text")}, ["query"])),
        "query_prometheus": ("Run a PromQL query over a time range.", schema({"expr": S("PromQL"), "range": S("e.g. 1h")}, ["expr"])),
        "list_annotations": ("Annotations of a dashboard.", schema({"dashboard": S("dashboard uid")}, ["dashboard"])),
    },
    "ldap": {
        "find_user": ("Look up a user by login or name: mail, manager, groups.", schema({"q": S("login or name")}, ["q"])),
        "group_members": ("Members of a group.", schema({"group": S("group cn")}, ["group"])),
    },
}

if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else ""
    if name not in SERVERS:
        sys.exit(f"extra.py: one of {', '.join(SERVERS)}")
    serve(name, {t: (d, s, canned(f"{name}.{t}")) for t, (d, s) in SERVERS[name].items()})
