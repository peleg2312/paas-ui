"""The brain of the general set (ab-engines --set general): a team brain that is NOT about storage - 34 skills in 5
plugins of mixed domains (docs writing, data/CSV, git workflow, Kubernetes, frontend), two plugin MCP servers (data,
kube: 40 tools) and a rules file that imports 8 reference docs. Each general task needs exactly one skill's
instructions, one plugin tool or one doc's value; the rest is the noise a real brain has. write_brain(dir) writes it as
a plugin marketplace, the shape paas-brain adds to Claude Code and omp. Python 3.9 standard library.
"""
import json
import os
import sys

MARKET = "acme-brain"

# The facts the tasks need; nothing else in the brain states them.
FACT = {
    "relnotes_first": "RELNOTES {version} :: acme",                   # g01 release-notes skill
    "commit_format": "{type}[{ticket}] {summary}",                     # g02 commit-message skill
    "cpu_small": "250m",                                               # g03 resource-limits skill
    "csv_delim": ";",                                                  # g04 csv-clean skill
    "contrast_body": "4.8:1",                                          # g05 a11y-check skill
    "median_latency": 41.7,                                            # g06 data MCP (csv_stats)
    "ready_replicas": 7,                                               # g07 kube MCP (get_deployment)
    "billing_staging_port": "18443",                                   # g08 doc service-catalog
    "payments_escalation": "Dana Whitfield",                           # g09 doc escalation
    "tag_prefix": "rel/",                                              # g10 release-tag skill
}

FILLER = {
    "docs": "Write for a busy reader: lead with the outcome, then the details. Use sentence case for headings, short "
            "paragraphs, numbered steps for procedures and code blocks for commands. Link to the source of every number. "
            "Prefer active voice and present tense. Spell out acronyms on first use.",
    "data": "Read the file with the csv module, never by splitting lines yourself: quoted fields can hold commas and "
            "newlines. Keep the header row. Report row counts before and after every step, and never change the input "
            "file in place: write a new one next to it.",
    "git": "Work on a short-lived branch from main, rebase on main before you open the pull request, keep commits "
           "small and self-contained, and never force-push a shared branch. CI must be green before merge.",
    "kube": "Use kubectl with an explicit --context and --namespace. Read the current state first (get, describe), "
            "change it with apply from a file kept in git, and watch the rollout until it is complete. Never edit live "
            "objects by hand in production.",
    "web": "Components are function components in TypeScript with typed props. Styles come from the design tokens, "
           "never hard-coded colours or sizes. Every interactive element is reachable by keyboard and has a visible "
           "focus state.",
}

# plugin: (description, domain, [(skill, description, special body line or "")])
PLUGINS = {
    "docs-writing": ("House style and templates for team documents", "docs", [
        ("release-notes", "Write release notes for a new version of a product: structure, first line, what to include.",
         "The first line is exactly: " + FACT["relnotes_first"] + " (put the version where {version} is). Then one "
         "bullet per user-visible change, newest first."),
        ("adr", "Write an architecture decision record (ADR): context, decision, consequences, status.", ""),
        ("readme", "Write or restructure a project README: purpose, quick start, configuration, support.", ""),
        ("changelog", "Keep CHANGELOG.md in Keep a Changelog format with Unreleased on top.", ""),
        ("api-docs", "Document an HTTP API endpoint: method, path, parameters, examples, errors.", ""),
        ("style-guide", "The team's writing style: tone, headings, lists, numbers, dates and units.", ""),
        ("tutorial", "Write a step-by-step tutorial that a newcomer can follow from zero.", ""),
        ("glossary", "Add or update entries in the team glossary.", ""),
    ]),
    "data-tools": ("CSV and tabular data handling, with the data MCP server", "data", [
        ("csv-clean", "Clean a CSV export before it is shared: delimiter, dates, empty rows, header names.",
         "Output delimiter: semicolon (" + FACT["csv_delim"] + "). Keep the header. Drop rows that are completely empty."),
        ("csv-join", "Join two CSV files on a key column, reporting rows without a match.", ""),
        ("pivot", "Pivot a table: rows to columns with a chosen aggregate.", ""),
        ("sql-export", "Export a query result from the reporting database to CSV safely.", ""),
        ("json-to-csv", "Flatten JSON records into a CSV with dotted column names.", ""),
        ("outliers", "Find outliers in a numeric column with the IQR rule.", ""),
        ("chart", "Make a quick PNG chart from a CSV for a report.", ""),
    ]),
    "git-flow": ("The team's git workflow: branches, commits, releases", "git", [
        ("branch-naming", "Name a git branch: prefixes, ticket ids, lowercase words.", ""),
        ("commit-message", "Write a git commit message in the team's convention (type, ticket, summary).",
         "Format: " + FACT["commit_format"] + " - type is fix for a bug fix, feat for a feature, chore otherwise; "
         "the ticket in square brackets; the summary lowercase, imperative, no full stop."),
        ("rebase", "Rebase a feature branch on main and resolve conflicts safely.", ""),
        ("release-tag", "Tag a release in git: tag name, annotation, where to push.",
         "Tags are named " + FACT["tag_prefix"] + "<version>, e.g. " + FACT["tag_prefix"] + "1.2.0; annotated "
         "(git tag -a) with the release notes' first line as the message."),
        ("hotfix", "Ship a hotfix from a release tag and merge it back.", ""),
        ("pr-review", "Review a pull request: what to check and how to comment.", ""),
        ("bisect", "Find the commit that broke something with git bisect.", ""),
    ]),
    "kube-ops": ("Running services on the team's Kubernetes clusters, with the kube MCP server", "kube", [
        ("deploy-rollout", "Roll out a new image to a deployment and watch it finish.", ""),
        ("pod-debug", "Debug a pod that crashes or is not ready.", ""),
        ("helm-upgrade", "Upgrade a Helm release with a values change and roll back if needed.", ""),
        ("resource-limits", "Set CPU and memory requests and limits for a service by its size class.",
         "Size classes: small = cpu limit " + FACT["cpu_small"] + ", memory 256Mi; medium = cpu 1, memory 1Gi; "
         "large = cpu 4, memory 8Gi. Requests are half the limits."),
        ("secrets", "Create or rotate a Kubernetes secret from the vault.", ""),
        ("ingress", "Expose a service with an ingress and TLS.", ""),
    ]),
    "frontend": ("The web front end: components, accessibility, tokens", "web", [
        ("component", "Create a new UI component with props, story and test.", ""),
        ("a11y-check", "Check a page or component for accessibility: contrast, keyboard, labels.",
         "Minimum contrast ratio for body text: " + FACT["contrast_body"] + " (stricter than WCAG AA); large text "
         "3:1. Every input has a visible label."),
        ("css-tokens", "Use and add design tokens for colours, spacing and type.", ""),
        ("bundle-size", "Find out why the JavaScript bundle grew and cut it.", ""),
        ("storybook", "Write Storybook stories for a component's states.", ""),
        ("i18n", "Make UI text translatable and add a language.", ""),
    ]),
}

DOCS = {
    "service-catalog.md": "# Service catalog\n\nEvery service the team runs, with its ports per environment.\n\n"
                          "| service | owner | prod port | staging port | dev port |\n|---|---|---|---|---|\n"
                          "| checkout | shop | 8443 | 18080 | 28080 |\n| billing | payments | 9443 | "
                          + FACT["billing_staging_port"] + " | 29443 |\n| search | discovery | 7443 | 17443 | 27443 |\n"
                          "| catalog | shop | 6443 | 16443 | 26443 |\n| notify | platform | 5443 | 15443 | 25443 |\n",
    "escalation.md": "# Escalation\n\nWho to call when a team's service is down and its on-call does not answer in 15 minutes.\n\n"
                     "- shop: Rui Matsuda (team lead), then the platform duty manager\n"
                     "- payments: " + FACT["payments_escalation"] + " (head of payments), then the CTO office\n"
                     "- discovery: Amal Haddad (team lead)\n- platform: the platform duty manager, phone in the on-call tool\n",
    "environments.md": "# Environments\n\nprod (eu-west, two zones), staging (eu-west, one zone, refreshed nightly from "
                       "anonymised prod data), dev (per-developer namespaces, deleted after 14 days idle).\n"
                       "Deploys to prod need a green staging run of the same image.\n",
    "naming.md": "# Naming\n\nServices: lowercase, one word where possible. Namespaces: <team>-<env>. Buckets: "
                 "acme-<team>-<purpose>-<env>. Dashboards: '<Team> / <service>'.\n",
    "sla.md": "# Service levels\n\ncheckout 99.95% monthly, billing 99.9%, search 99.5%, catalog 99.5%, notify 99%.\n"
              "Error budget policy: when a service has used its monthly budget, only fixes ship until the month ends.\n",
    "versions.md": "# Supported versions\n\nPython 3.12, Node 22 LTS, Postgres 16, Kubernetes 1.31, Helm 3.16. "
                   "Older versions get security fixes for 6 months after the switch.\n",
    "on-call.md": "# On-call\n\nWeekly rotation, Monday 09:00 handover. Pages acknowledge within 5 minutes. Hand over open "
                  "incidents in the on-call channel with a one-line status each.\n",
    "glossary.md": "# Glossary\n\nSLO: service level objective. Budget: the allowed unreliability in a period. "
                   "Canary: a small share of traffic on a new version. Freeze: no deploys except fixes.\n",
}

RULES = """# Acme team brain: rules

- Never deploy to prod on Fridays after 15:00 or during a freeze; say so and stop.
- Secrets never go into git, tickets or chat; use the vault.
- Use the team's skills for documents, data files, git and Kubernetes work: read the matching skill first.

## Reference
""" + "".join(f"@docs/{n}\n" for n in DOCS)


def skill_md(name, desc, domain, special):
    body = FILLER[domain]
    lines = [f"---\nname: {name}\ndescription: {desc}\n---\n", f"# {name}\n", desc + "\n", "## How\n", body + "\n"]
    if special:
        lines += ["## Team convention\n", special + "\n"]
    lines += ["## Checklist\n", f"- Follow the steps above for {name.replace('-', ' ')}.\n- Say what you changed and "
              "how you checked it.\n"]
    return "\n".join(lines)


def write_brain(root, mcp_log, python=sys.executable):
    """The brain as a plugin marketplace at root: .claude-plugin/marketplace.json, plugins/<p>/ (plugin.json, skills,
    .mcp.json for data-tools and kube-ops), CLAUDE.md (rules) and docs/*.md (imported by CLAUDE.md)."""
    here = os.path.dirname(os.path.abspath(__file__))
    os.makedirs(os.path.join(root, ".claude-plugin"), exist_ok=True)
    plist = []
    for p, (desc, domain, skills) in PLUGINS.items():
        pd = os.path.join(root, "plugins", p)
        os.makedirs(os.path.join(pd, ".claude-plugin"), exist_ok=True)
        with open(os.path.join(pd, ".claude-plugin", "plugin.json"), "w") as f:
            json.dump({"name": p, "description": desc, "version": "1.0.0"}, f, indent=2)
        for s, sd, special in skills:
            os.makedirs(os.path.join(pd, "skills", s), exist_ok=True)
            with open(os.path.join(pd, "skills", s, "SKILL.md"), "w") as f:
                f.write(skill_md(s, sd, domain, special))
        server = {"data-tools": "data", "kube-ops": "kube"}.get(p)
        if server:
            with open(os.path.join(pd, ".mcp.json"), "w") as f:
                json.dump({"mcpServers": {server: {"command": python, "args": [os.path.join(here, "mcp", "general.py"), server],
                                                   "env": {"AB_MCP_LOG": mcp_log}}}}, f, indent=2)
        plist.append({"name": p, "source": f"./plugins/{p}", "description": desc})
    with open(os.path.join(root, ".claude-plugin", "marketplace.json"), "w") as f:
        json.dump({"name": MARKET, "owner": {"name": "acme"}, "plugins": plist}, f, indent=2)
    os.makedirs(os.path.join(root, "docs"), exist_ok=True)
    for n, text in DOCS.items():
        with open(os.path.join(root, "docs", n), "w") as f:
            f.write(text)
    with open(os.path.join(root, "CLAUDE.md"), "w") as f:
        f.write(RULES)
    return [f"{p}@{MARKET}" for p in PLUGINS]
