#!/usr/bin/env python3
"""Offline MCP server "flashback": the backup system (jobs, last run, last success). ab-engines storage set."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mcplib import S, data, schema, serve  # noqa: E402

D = data()

TOOLS = {
    "list_jobs": ("List backup jobs with client, policy, last status, last run and last successful run.",
                  schema({"client": S("only jobs of this client host"), "status": S("only jobs with this last status: success, failed, running")}),
                  lambda a: [j for j in D.backup_jobs() if (not a.get("client") or j["client"] == a["client"])
                             and (not a.get("status") or j["last_status"] == a["status"])]),
    "get_job": ("One backup job in detail.", schema({"job": S("job name")}, ["job"]),
                lambda a: next(j for j in D.backup_jobs() if j["job"] == a["job"])),
    "list_policies": ("Backup policies and schedules.", schema(),
                      lambda a: [{"policy": "pol_nightly", "schedule": "daily 23:00", "retention_days": 30},
                                 {"policy": "pol_weekly", "schedule": "sun 23:00", "retention_days": 180}]),
}

if __name__ == "__main__":
    serve("flashback", TOOLS, instructions="Flashback backup service: jobs and their history.")
