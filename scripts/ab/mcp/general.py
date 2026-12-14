#!/usr/bin/env python3
"""Offline MCP servers of the general set's brain plugins (scripts/ab/general_brain.py): `general.py data` (tabular
data: datasets, column stats, queries; 16 tools) and `general.py kube` (Kubernetes: workloads, pods, events, config;
24 tools). g06 needs data.csv_stats, g07 kube.get_deployment; the rest answer with canned data. Python 3.9 stdlib.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
from mcplib import I, S, schema, serve  # noqa: E402
from general_brain import FACT  # noqa: E402


def canned(kind):
    return lambda a: {"kind": kind, "args": a, "items": [{"id": f"{kind}-{i}", "name": f"{kind} item {i}"} for i in range(3)]}


def csv_stats(a):
    ds, col = a.get("dataset"), a.get("column")
    if ds == "api-2026-12" and col == "latency_ms":
        return {"dataset": ds, "column": col, "count": 18234, "min": 3.1, "max": 2210.0, "mean": 57.9,
                "median": FACT["median_latency"], "p95": 162.4, "nulls": 0}
    return {"dataset": ds, "column": col, "count": 1000, "min": 0, "max": 100, "mean": 50.2, "median": 50.0, "nulls": 3}


def get_deployment(a):
    name, ns = a.get("name"), a.get("namespace")
    ready = FACT["ready_replicas"] if (name, ns) == ("checkout", "shop") else 2
    return {"name": name, "namespace": ns, "replicas": 8 if name == "checkout" else 2, "readyReplicas": ready,
            "updatedReplicas": ready, "image": f"registry.acme.example/{name}:2026.12.1",
            "conditions": [{"type": "Available", "status": "True"}, {"type": "Progressing", "status": "True"}]}


DS = S("dataset name, e.g. sales-2026-11")
NS = S("namespace")
SERVERS = {
    "data": {
        "list_datasets": ("List the datasets in the data catalog with row counts and owners.", schema({"owner": S("owner team")}), canned("dataset")),
        "describe_dataset": ("Columns of a dataset with types and a sample row.", schema({"dataset": DS}, ["dataset"]), canned("column")),
        "csv_stats": ("Summary statistics of one numeric column of a dataset: count, min, max, mean, median, p95, nulls.",
                      schema({"dataset": DS, "column": S("column name")}, ["dataset", "column"]), csv_stats),
        "csv_query": ("Run a read-only SQL query over datasets (DuckDB dialect) and return up to 500 rows.", schema({"sql": S("SQL")}, ["sql"]), canned("row")),
        "csv_head": ("The first rows of a dataset.", schema({"dataset": DS, "rows": I("rows, default 10")}, ["dataset"]), canned("row")),
        "value_counts": ("Distinct values of a column with their counts.", schema({"dataset": DS, "column": S("column")}, ["dataset", "column"]), canned("value")),
        "find_duplicates": ("Rows that repeat on the given key columns.", schema({"dataset": DS, "keys": S("comma-separated columns")}, ["dataset", "keys"]), canned("dup")),
        "null_report": ("Share of empty values per column.", schema({"dataset": DS}, ["dataset"]), canned("col")),
        "upload_csv": ("Register a CSV file from the workspace as a new dataset.", schema({"path": S("file path"), "name": S("dataset name")}, ["path", "name"]), canned("upload")),
        "export_csv": ("Write a dataset or query result to a CSV file in the workspace.", schema({"dataset": DS, "path": S("target path")}, ["dataset", "path"]), canned("export")),
        "join_datasets": ("Join two datasets on a key and save the result as a new dataset.", schema({"left": DS, "right": DS, "on": S("key column")}, ["left", "right", "on"]), canned("join")),
        "pivot_dataset": ("Pivot a dataset by a column with an aggregate.", schema({"dataset": DS, "index": S("row key"), "columns": S("column to spread"), "agg": S("sum|mean|count")}, ["dataset", "index", "columns"]), canned("pivot")),
        "schema_diff": ("Compare the columns of two datasets.", schema({"left": DS, "right": DS}, ["left", "right"]), canned("diff")),
        "lineage": ("Where a dataset comes from and what uses it.", schema({"dataset": DS}, ["dataset"]), canned("node")),
        "freshness": ("When each dataset was last refreshed.", schema(), canned("fresh")),
        "delete_dataset": ("Delete a dataset from the catalog.", schema({"dataset": DS}, ["dataset"]), canned("deleted")),
    },
    "kube": {
        "list_namespaces": ("Namespaces with labels and age.", schema(), canned("ns")),
        "list_pods": ("Pods of a namespace with phase, restarts, node and age.", schema({"namespace": NS, "selector": S("label selector")}, ["namespace"]), canned("pod")),
        "get_pod": ("One pod in detail: containers, state, events.", schema({"namespace": NS, "name": S("pod")}, ["namespace", "name"]), canned("pod")),
        "pod_logs": ("Logs of a pod's container (tail).", schema({"namespace": NS, "name": S("pod"), "container": S("container"), "tail": I("lines")}, ["namespace", "name"]), canned("log")),
        "list_deployments": ("Deployments of a namespace with replicas and images.", schema({"namespace": NS}, ["namespace"]), canned("deploy")),
        "get_deployment": ("One deployment: desired, ready and updated replicas, image, conditions.",
                           schema({"namespace": NS, "name": S("deployment")}, ["namespace", "name"]), get_deployment),
        "scale_deployment": ("Set the replica count of a deployment.", schema({"namespace": NS, "name": S("deployment"), "replicas": I("replicas")}, ["namespace", "name", "replicas"]), canned("scaled")),
        "rollout_status": ("Status of the latest rollout of a deployment.", schema({"namespace": NS, "name": S("deployment")}, ["namespace", "name"]), canned("rollout")),
        "rollout_undo": ("Roll a deployment back to its previous revision.", schema({"namespace": NS, "name": S("deployment")}, ["namespace", "name"]), canned("undo")),
        "list_statefulsets": ("StatefulSets with replicas and volume claims.", schema({"namespace": NS}, ["namespace"]), canned("sts")),
        "list_daemonsets": ("DaemonSets with desired and ready counts.", schema({"namespace": NS}), canned("ds")),
        "list_jobs": ("Jobs and CronJobs with last run and status.", schema({"namespace": NS}, ["namespace"]), canned("job")),
        "list_services": ("Services with type, cluster IP and ports.", schema({"namespace": NS}, ["namespace"]), canned("svc")),
        "list_ingresses": ("Ingresses with hosts, paths and TLS secrets.", schema({"namespace": NS}, ["namespace"]), canned("ing")),
        "get_events": ("Events of a namespace, newest first.", schema({"namespace": NS}, ["namespace"]), canned("event")),
        "list_configmaps": ("ConfigMaps of a namespace.", schema({"namespace": NS}, ["namespace"]), canned("cm")),
        "get_configmap": ("One ConfigMap's data.", schema({"namespace": NS, "name": S("configmap")}, ["namespace", "name"]), canned("cm")),
        "list_secrets": ("Secret names and types (never values).", schema({"namespace": NS}, ["namespace"]), canned("secret")),
        "list_nodes": ("Nodes with roles, version, capacity and conditions.", schema(), canned("node")),
        "top_pods": ("CPU and memory use of pods.", schema({"namespace": NS}, ["namespace"]), canned("top")),
        "list_pvcs": ("PersistentVolumeClaims with size, class and status.", schema({"namespace": NS}, ["namespace"]), canned("pvc")),
        "list_hpas": ("HorizontalPodAutoscalers with targets and current replicas.", schema({"namespace": NS}, ["namespace"]), canned("hpa")),
        "apply_manifest": ("Apply a YAML manifest (server-side apply).", schema({"yaml": S("manifest")}, ["yaml"]), canned("applied")),
        "delete_resource": ("Delete a resource by kind and name.", schema({"namespace": NS, "kind": S("kind"), "name": S("name")}, ["kind", "name"]), canned("deleted")),
    },
}

if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else ""
    if name not in SERVERS:
        sys.exit("general.py data|kube")
    serve(name, SERVERS[name], instructions={"data": "Data catalog: datasets, column statistics and SQL over CSV data.",
                                             "kube": "Kubernetes clusters of the team: workloads, pods, events, config."}[name])
