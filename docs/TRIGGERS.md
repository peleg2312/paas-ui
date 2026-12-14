# Event-triggered runs (webhooks)

A Schedule job can start on an event instead of a clock: a GitLab push, a label added to an issue or merge request, a
comment, a pipeline, or a monitoring alert. The event calls a webhook. The gate checks it, and the job's prompt runs as
that person with their brains on, like any scheduled run. The answer lands in their Reports (`~/reports/scheduled/`) and
under Conversations, where **Continue in Chat** opens it. This is the same idea as the OpenHands resolver and Coder Tasks,
using only what is already on the VM.

## Set one up

1. Schedule tab > **New schedule** > Starts: **On an event (GitLab or monitoring webhook)**. Choose the events and the
   filters (below), write the prompt and save.
2. The card shows the **webhook URL** and, only this once, the **secret token**. Copy both. **Generate new token** makes
   a new one, and the old token stops working at once. `jobs.json` keeps only a SHA-256 of the token, so a lost token
   cannot be shown again.
3. GitLab: project (or group) > Settings > Webhooks. Paste the URL and the token into **Secret token**, then tick the
   triggers (Push, Issues, Comments, Merge request, Pipeline). The gate uses its own certificate, so either add that
   certificate's CA to GitLab or untick **Enable SSL verification**.
4. Alert tools (Alertmanager, Grafana, Zabbix, anything that POSTs JSON) can send the token in `X-Paas-Token` or
   `Authorization: Bearer <token>`. A tool that cannot set headers can add `?token=<token>` to the URL. That URL then
   holds the secret, so keep it out of shared configs and logs where you can.

```
POST https://<vm>:3001/paas-gate/hook/<user>/<job id>
X-Gitlab-Token: <token>          (or X-Paas-Token, Authorization: Bearer, ?token=)
```

| Answer | Meaning |
|---|---|
| `202 {"ok":true,"started":true}` | matched, so the run is starting |
| `200 {"ok":true,"skipped":"<why>"}` | token good but the filters did not match, or the job is paused. GitLab sees success, so it does not disable the hook |
| `403` | no such person, no such webhook job, wrong token, or unsafe `jobs.json` (all four get the same answer) |
| `413` | body over 1 MB |
| `429` | more than 10 runs a minute for this job (`GATE_HOOK_PER_MINUTE` in `/etc/paas/gate.env`), or more than 30 refused calls from one address in 10 minutes |

## Filters

**Events** must list at least one kind. Every filter left empty matches everything. `*` matches within one path part,
`**` matches across parts, `?` matches one character, and commas separate alternatives. Case is ignored.

| Filter | Applies to | Compared with |
|---|---|---|
| Events | all | `push` (also tag pushes), `merge_request`, `issue`, `note` (comment), `pipeline`, `alert` (any non-GitLab JSON) |
| Project | GitLab kinds | `project.path_with_namespace`, for example `platform/*` |
| Branch | push, merge request, comment on a merge request, pipeline | pushed branch, MR target branch, pipeline ref. A tag push or tag pipeline never matches a branch filter |
| Label added | issue, merge request | only labels **just added**: in `changes.labels.current` and not in `changes.labels.previous`. An update that leaves the labels unchanged does not match |
| Status | pipeline, alert | `object_attributes.status` (`failed`, `success`, ...) or the alert's `status`/`state` (`firing`, `resolved`) |

The kind comes from GitLab's `object_kind`, else the `X-Gitlab-Event` header. A body with neither is an `alert`. A body
that is not JSON is taken as a plain-text alert. Other GitLab kinds (wiki, job, deployment, ...) never match.

## What the run sees

The person's prompt comes first. After it come a note that the event is untrusted data, and a short summary of the
event in a fenced block. The fence is longer than any `~` run in the text, so the event cannot close it early. The
summary holds the kind, project, branch or ref, who made the change, commit titles (up to 20), the MR or issue title,
URL, labels added and description (cut to 1500 characters), the comment text, the pipeline's status and failed jobs, and
the alert's title, status, severity and alerts (up to 10). Control characters are removed and everything is capped (6000
characters in all).

The raw payload is saved beside the report as `<job>-<stamp>.event.json`, for reference. The report's header line reads
`webhook: <kind> <project>` (for alerts, `webhook: alert <title>`), and the run list shows the same.

## Prompt injection: read this before you point a webhook at a project

Anyone who can push a commit, open an issue, write a comment or shape an alert can put text in front of Claude. Commit
messages, MR descriptions and comments are written by other people. The gate never executes anything from a payload: it
only filters and summarises it, and the prompt marks it as untrusted. That framing helps, but it is not a guarantee.

- Scheduled and webhook runs are unattended. Anything that would ask for permission is skipped, so keep their prompts
  to reading, reviewing and reporting.
- Prefer filters that need a trusted person to act: a **label added** (only project members can label), a protected
  branch, `failed` pipelines. Avoid "every comment" on projects where outsiders can comment.
- Remember that the run has the person's own access: their brains, their git credentials and their files. Use a job's
  folder that holds nothing sensitive.
- Each run is capped by the VM-wide model and spend limit (`/etc/paas/schedule.env`) and stops after 30 minutes.

## How it works

```
GitLab / alert --POST--> gate :3001 (root)  /paas-gate/hook/<user>/<id>, no cookie needed
                         1. name and id patterns; /etc/paas/users/<user>.env exists and <user>.locked does not; uid != 0
                         2. reads ~user/.claude/paas-schedule/jobs.json only: .claude and paas-schedule must be real
                            directories owned by the person, jobs.json a real file of theirs (O_NOFOLLOW), under 4 MB
                         3. sha256(token) == job.tokenHash (constant time); job.trigger == "webhook"
                         4. body <= 1 MB; filters (ui/tabs/paas-schedule/triggers.cjs); 10 runs/min per job
                         5. event -> /run/paas-hooks/<uid>-<rand>.json (dir root 0711; file the person's, 0600; swept after 1 h)
                         6. node server.js --start <user> <id> --event <file>  (root), then answers 202
server.js --start        the same code as the timer's --tick: systemd-run --uid=<user> (runuser without systemd), in the
                         person's UI memory and CPU budget
server.js --run <id> --why webhook --event <file>   (as the person)
                         summary + payload copy, claude -p, report in ~/reports/scheduled, runs[] with event and session
```

A job that is already running when an event arrives skips that event ("Already running", in the journal). The
filters and the summary are pure functions in `triggers.cjs`, shared by the gate and the tab. Tests:
`node tests/test_schedule_triggers.js` (filters and summaries on the sample payloads in `tests/fixtures/webhooks/`) and,
as root on a test machine, `sh tests/test_schedule_hook.sh` (the whole path through a gate on port 3901 with a fake claude).
