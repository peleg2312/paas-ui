paas-kit  -  VM-wide add-ons for Claude, kept apart from the brain
====================================================================

One install (root). rtk and Headroom are on for every user on the VM, including users created later, whatever brain
(team) they use, or none - no question asked, and users cannot turn them off (Claude's managed settings rank above
anyone's own settings); only root can (below). The coding plugins (code-graph, fastapi-api, ponytail) are plugins of
the paas Market: each user adds the ones they want. Each plugin is self-contained (its own engine and wheels, no
need for the kit): it works the same on the VM and on a laptop that adds it from the paas Market. It does not change the brain, any team repository,
managed-settings.json or anyone's own settings.

WHAT IS IN IT
  rtk                shorter shell output for the model, with rtk's own Claude Code hook, as rtk ships it: every
                     command rtk knows runs in its short form - git, ls, tree, cat / head / tail, grep / rg / find,
                     tests (pytest, go, cargo, npm, vitest ...), linters, builds, oc / kubectl / docker / helm, curl,
                     aws, psql ... ("git status" becomes "rtk git status": the same command, compact output). The model
                     types plain commands and never needs to know. What rtk cut: rtk recall <hash> (rtk prints it).
                     One check in front: a command the model writes as "rtk ..." itself is refused (the brain's
                     read-only guard does not look inside "rtk oc delete ..."); rtk's own rewrites are not affected.
                     rtk is built from source with a patch (rtk-patches/), tested command by command on storage,
                     Kubernetes, Linux and coding output: oc / kubectl get pods lists every unhealthy pod with its real
                     reason (rtk as shipped counts crash-looping pods as running and shows 10); grep keeps whole lines;
                     no list is cut any more (rtk cut pytest failures at 5, ls at 50, df / rsync at 20 lines, ...).
                     Left as typed by default, because rtk loses facts there: oc / kubectl logs (last 100 lines only),
                     oc / kubectl describe, aws (JSON reduced to one sample item), ps (command lines cut), ruff (rule
                     summary without file:line), ls -l (owner, date, exact size). Root: paas-kit rtk exclude <cmd
                     prefix or ^regex>... | none | default.
  Headroom           a small local service between the coding agents (Claude Code, omp) and LiteLLM. Profile safe
                     (the default): strict lossless - JSON lists from the MCP servers become compact tables, every row
                     and value kept (measured: volume list 70%, host list 53%, port list 68% fewer tokens). Everything
                     else reaches the model as the tool printed it: error output, logs (also their last lines), diffs,
                     grep / find / df / ps output, and every file the model reads - with the read tool or with cat /
                     head / tail / sed -n - byte for byte; JSON keeps every value, type and number (written without
                     spaces or as a table). The person's own messages, the system prompt and the tool definitions are
                     not changed. What else Headroom changes in a request: Claude Code's tool list is put in name
                     order, a cache_control marker is set on the newest message (both every time the same way), and
                     an OpenAI request's max_tokens is sent on as max_completion_tokens (omp sends that itself; LiteLLM
                     passes it on). Check it on the VM: python3 scripts/headroom-check.py (a second Headroom in front
                     of a recording model; 32 tool outputs in both formats; exit 1 on any loss). For safe, the kit
                     turns off parts of Headroom 0.45.0 that changed what the model sees (measured): its text folds
                     (repeated log lines became "... (repeated 50 times)", colours stripped, grep regrouped, git diff's
                     index lines dropped), its diff compressor (dropped hunks), its tool-definition rewriting (line
                     breaks of every tool description removed, examples dropped), and in every profile its
                     cross-turn de-duplication (a repeated tool output became a pointer, and with Claude Code later
                     the first copy too - the output was gone). profile full
                     adds Headroom's other compressors: long logs keep their errors and the rest is fetched
                     back on request (lossy, not recommended). Kompress (Headroom's AI text compressor) is not shipped:
                     in testing it saved 2-11%, cost ~0.8 GB RAM and seconds of CPU, and damaged answers.
                     Runs in token mode: every tool result is compressed, also when Claude makes many tool calls in
                     a row (Headroom's cache mode does not then); the compressed form is the same on every request,
                     so the prompt cache behind LiteLLM (the model server's prefix caching) keeps working. Checked
                     through LiteLLM 1.110.2 (openai/, deepseek/ and hosted_vllm/ models, and Claude Code's Anthropic
                     format), 18-request sessions with 2 workers: every request reaching the model server starts with
                     the previous one byte for byte, tool definitions unchanged. For that the kit turns off two Headroom
                     features that rewrite earlier messages: the "stale read" marker that replaced an older file read
                     after an edit (5 cache misses in 15 requests, and the model lost the file), and the "age" rule
                     that compressed protected results (file reads, omp's ast_grep / ast_edit / lsp) once they were
                     older than the newest 30% of messages. No reply cache, HTTP/1.1 to LiteLLM.
                     Workers: half the CPU cores, at least 2, at most 4 ("workers" in /etc/paas-kit/kit.json), about
                     0.4 GB each. Measured on 4 cores, extra time per request with 20 sessions at once: 1 worker
                     +183 ms, 2 workers +74 ms, 4 workers +87 ms, 8 workers +103 ms (more workers than half the cores
                     only take CPU from the sessions). Above 6 workers raise MemoryMax in paas-headroom.service.
                     Offline: Headroom's air-gap switch (HEADROOM_OFFLINE) and the telemetry, beacon, update-check and
                     download switches are set; strace shows no connection but the one to the model address. DeepSeek
                     and GLM token counts are estimated (their tokenizers are not shipped; nothing is downloaded).
                     One upstream attempt per request (HEADROOM_RETRY_MAX_ATTEMPTS=1; Headroom's default 3): Claude
                     Code and omp retry by themselves, so Headroom's retries only multiplied the calls in an outage.
                     If Headroom stops, a check every minute sends new sessions straight to the model again.
                     omp (the other coding agent, OpenAI chat/completions to LiteLLM) goes through the same Headroom:
                     /etc/paas-kit/route.json (or: paas-kit route --engine omp) names the base URL a new omp session
                     uses now - http://127.0.0.1:8787/v1 while Headroom answers, else LiteLLM's own /v1 - and paas-omp
                     writes it into each person's ~/.omp/agent/models.yml. Only when the person's LiteLLM is the one
                     Headroom forwards to (route.json "omp.upstream"); a personal model profile elsewhere goes direct.
                     Tested with omp: streaming, reasoning_content (sent back on every later turn), thinking and tool
                     calls pass through unchanged; a 150-row JSON tool result 33.6k -> 8.1k characters (every row
                     kept), the same on every later request. omp's read, grep, glob, edit and write results are never
                     touched; JSON from bash (not a cat / tail of a file), eval and MCP tools becomes compact. Same
                     pass rate with and without Headroom on scripts/ab-engines.py --mock (15/15 omp and Claude Code;
                     a mock says nothing about answer quality - with the real model compare a run of
                     scripts/ab-engines.py with one after `paas-kit headroom omp off`). What Headroom cannot see
                     whole: a line omp itself cut (over 768 bytes: one-line JSON, omp setting
                     tools.outputMaxColumns) or an output omp shortened in the middle (over 50 KB:
                     tools.artifactSpillThreshold).
                     Root: paas-kit headroom omp off (omp straight to the model, Claude still through it).
OPTIONAL: plugins of the paas Market (each user adds them; root can force one on for everyone)
  code-graph         for large code bases: a graph of the git repository (functions, classes, imports, callers,
                     tests) the model asks instead of reading many files - what a change breaks, who calls what,
                     review context. Built once per repository (/code-graph:build), kept up to date after edits.
                     Carries the code-review-graph wheels: on the VM one shared environment (/opt/paas/plugin-venvs,
                     built at install); elsewhere it builds its own in ~/.cache/paas-plugins on first use (about
                     a minute, the first session says "preparing").
                     Measured on this repository: 2.4x faster on call-chain / impact questions; Grep stays the tool
                     for one-step lookups (the skill says so). Plus ast-grep (structural code search) on the PATH.
  fastapi-api        build Python REST APIs offline: /fastapi-api:new <name> (template with tests), `paas-kit venv`
                     (FastAPI, uvicorn, pydantic, SQLAlchemy, alembic, psycopg, httpx, pytest, ruff, mypy from the
                     plugin's own wheels, Python 3.12 or 3.9), the rules skill and an api-reviewer agent.

  ponytail           coding mode (DietrichGebert/ponytail 5.3.3, MIT, offline copy in brain-plugins/): reuse what
                     exists, write the smallest correct change, never cut validation, security or tests; ends each
                     reply with what was skipped; /ponytail-review, /ponytail-audit. Measured here on two FastAPI tasks
                     with a small model: about 18% faster, 19% fewer output tokens, 35% less code; once the model did
                     not run the tests it was asked to run, and said so. For coding, not storage chats.
                     It is a plugin of the paas Market (the brain's catalogue, brain-dev): the installer adds it to
                     /opt/paas/plugins when the brain there does not carry it yet. Users add it in the Market.
                     Root, for everyone: paas-kit plugin on ponytail (off: back to each user's choice). Needs Node.js:
                     the web UI's own, or the system's; without it the hooks stay quiet and the commands still work.

NEEDS
  RHEL 9 (or similar) with python3.12:  dnf install -y python3.12      About 1.5 GB free in /opt. Headroom: about
  0.4 GB of memory a worker (2 workers on 4 cores, 4 on 8 or more), a few percent of one CPU core for 5 users at once
  ("workers" in /etc/paas-kit/kit.json).

INSTALL (root)
  unzip paas-kit-<version>.zip
  sudo sh paas-kit/install.sh
      It finds the model address the VM uses today (managed settings, /etc/environment, /etc/profile.d or the
      users' settings). If it says NOT FOUND:  sudo sh paas-kit/install.sh --upstream https://<your-glm-address>
  paas-kit status                      check: "answering", "new sessions through Headroom", plugins on
  Start a new Claude session (web UI: a new chat) - running sessions keep the old setting until restarted.

UPDATE
  unzip the new zip, sudo sh paas-kit/install.sh  (settings in /etc/paas-kit/kit.json are kept)

USE
  everyone:   paas-kit status          paas-kit venv .          paas-kit graph build | update | status
              paas-kit gain            your rtk savings
              paas-kit route --engine omp [--json]   the model base URL a new omp session uses now
  in Claude:  /code-graph:build        /fastapi-api:new my-api  (after adding those plugins in the paas Market)
  root:       paas-kit headroom off | on               all sessions straight to the model / through Headroom
              paas-kit headroom profile safe | full    safe (default): JSON tables only / full: every compressor
              paas-kit rtk exclude oc kubectl grep     commands rtk leaves as typed (none / default)
              paas-kit headroom upstream <url>         another model address
              paas-kit headroom omp off | on           omp straight to the model / through Headroom (default on)
              paas-kit headroom openai-upstream <url>  where Headroom sends omp's OpenAI requests ("same": the
                                                       model address above, the default; LiteLLM serves both)
              paas-kit plugin off | on rtk             rtk off / on for everyone
              paas-kit plugin on | off code-graph      a Market plugin forced on for everyone / back to each user's choice
                                                       (also fastapi-api, ponytail)
  logs:       journalctl -u paas-headroom              savings: paas-kit status

REMOVE
  sudo sh /opt/paas-kit/kit/uninstall.sh

LICENSES
  rtk (rtk-ai/rtk v1.2.1, built from source as a static binary): see /opt/paas-kit/kit/rtk/LICENSE.
  Headroom, code-review-graph, ast-grep, FastAPI and the rest: their own licenses in the wheels.

FILES
  /opt/paas-kit/{kit,bin,venv,tiktoken}   /etc/paas-kit/kit.json   /etc/claude-code/managed-settings.d/60-paas-kit.json
  /etc/paas-kit/route.json (for omp and other tools: the base URL each engine uses now)
  /opt/paas-kit/kit/headroom-site/sitecustomize.py (fixes for Headroom 0.45.0: several workers; shell file reads
  verbatim; failed results verbatim at any size; profile safe: no diff compressor, tool definitions as sent; only the
  Headroom service loads it)
  /etc/systemd/system/paas-headroom.service, paas-kit-watch.{service,timer}
  /usr/local/bin/{paas-kit,ast-grep,rtk}   /opt/paas/plugin-venvs (code-graph's shared environment)
