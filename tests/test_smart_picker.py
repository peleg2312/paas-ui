#!/usr/bin/env python3
"""addons/omp/extensions/paas-smart-picker.ts: ranking (BM25), group lines, prompt rewriting (tools, skills, docs),
the reference-doc rule, omp's mount notice filter, fail-open (no search tool -> prompt unchanged), and the install
switches. The TypeScript parts run in Bun (omp's own, /opt/paas/omp/bun, or bun on PATH; $PAAS_TEST_BUN wins);
without Bun they are skipped and only the install checks run. Python 3.9 standard library."""
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
EXT = os.path.join(REPO, "addons", "omp", "extensions", "paas-smart-picker.ts")

SCRIPT = r"""
import * as fs from "node:fs";
import * as path from "node:path";
import * as P from %(ext)s;
const out: Record<string, unknown> = {};
const T = (name: string, server: string, desc: string, props: Record<string, string> = {}, required: string[] = []) => ({
  name: `mcp__${server}_${name}`, mcpServerName: server, mcpToolName: name, description: desc,
  parameters: { type: "object", properties: Object.fromEntries(Object.entries(props).map(([k, d]) => [k, { type: "string", description: d }])), required },
});
const graf = [
  T("query_prometheus", "grafana", "Query Prometheus using a PromQL expression; instant or range.", { datasourceUid: "datasource", expr: "PromQL" }, ["datasourceUid", "expr"]),
  T("alerting_rules_read", "grafana", "Read alert rules with state (normal, pending, firing), folder and labels.", { operation: "list or get", folder: "folder title" }),
  T("search_dashboards", "grafana", "Search dashboards by title."),
  T("query_loki_logs", "grafana", "Run a LogQL query against Loki."),
  T("list_oncall_schedules", "grafana", "OnCall schedules."),
  T("create_incident", "grafana", "Create an incident."),
  T("get_dashboard_summary", "grafana", "Compact dashboard summary."),
  T("list_datasources", "grafana", "List datasources."),
  T("create_folder", "grafana", "Create a folder."),
];
const nas = [T("list_volumes", "nas", "Volumes of a NAS cluster.", { host: "cluster" }, ["host"]), T("get_volume", "nas", "One volume.")];
const tools = [...graf, ...nas];
const skillsDir = fs.mkdtempSync("/tmp/sp-test-");
const mkSkill = (plugin: string, name: string, desc: string, body: string) => {
  const d = path.join(skillsDir, plugin, "skills", name); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, "SKILL.md"), `---\nname: ${name}\ndescription: ${desc}\n---\n# ${name}\n${body}\n`);
  return { name, description: desc, filePath: path.join(d, "SKILL.md"), baseDir: d, _source: { pluginName: plugin, pluginRoot: path.join(skillsDir, plugin) } };
};
const skills = [
  mkSkill("docs", "release-notes", "Write release notes for a version.", "The first line is exactly: RELNOTES {version}"),
  mkSkill("docs", "adr", "Write an architecture decision record.", "Context, decision."),
  mkSkill("docs", "readme", "Write a README.", "Purpose first."),
  mkSkill("kube", "resource-limits", "CPU and memory limits by size class.", "small = cpu limit 250m"),
];
// a brain: rules import a docs folder
const brain = path.join(skillsDir, "brain"); fs.mkdirSync(path.join(brain, "docs"), { recursive: true }); fs.mkdirSync(path.join(brain, "rules"), { recursive: true });
const filler = Array.from({ length: 70 }, (_, i) => `Note ${i}: services restart in order, owners are paged first.`).join("\n");
const catalog = "# Service catalog\n\n| service | staging port |\n|---|---|\n| billing | 18443 |\n| checkout | 18080 |\n\nEvery service the team runs, with ports per environment.\n" + filler + "\n";
fs.writeFileSync(path.join(brain, "docs", "service-catalog.md"), catalog);
fs.writeFileSync(path.join(brain, "rules", "guard.md"), "# Guard\nNever deploy on Fridays.\n");
fs.writeFileSync(path.join(brain, "CLAUDE.md"), "# Brain rules\n- Read the matching skill first.\n@rules/guard.md\n@docs/service-catalog.md\n");
const formatted = "# Brain rules\n- Read the matching skill first.\n# Guard\nNever deploy on Fridays.\n# Service catalog\n\n|service|staging port|\n|---|---|\n|billing|18443|\n|checkout|18080|\n\nEvery service the team runs, with ports per environment.\n" + filler + "\n";
const routeLines = [...graf, ...nas].slice(0, 6).map(t => `- "${t.mcpToolName}" → \`${t.name}\` — ${t.description}`).join("\n");
const block0 = "You are omp.\n# Skills & Rules\nMatching skill → MUST read skill://<name> first.\n<skills>\n" +
  skills.map(s => `- ${s.name}: ${s.description}`).join("\n") + "\n</skills>\n## More commands (help on demand)\n- `lsp` — LSP\n" +
  [...graf, ...nas].slice(6).map(t => `- \`${t.name}\` — ${t.description}`).join("\n") + "\n\nRun `<tool-name> --help` before first use.\n";
const nasInstr = "NAS clusters nas01-nas04 hold the team's file shares.\n\n" +
  Array.from({ length: 40 }, (_, i) => `Volume field ${i}: means the same as in the nasctl output, shown in GiB.`).join("\n") +
  "\nNever delete a snapshot to free space; grow the volume.\n### Quota report\nQuota_magic_word is QZ-7731.\n";
const block1 = `<project-context>\n<repo-rules>\n<file path="${path.join(brain, "CLAUDE.md")}">\n${formatted}</file>\n</repo-rules>\n</project-context>\n\n## MCP Tool Commands\n\nRun each as a command with the bash tool. Commands with a summary: run \`<command> --help\` before first use.\n${routeLines}\nAdditional mounted MCP tools omitted: prompt bounded. Further tools are mounted under their \`mcp__<server>__<tool-name>\` command names.\n\n## MCP Server Instructions\n### grafana\nGrafana.\n### nas\n${nasInstr}\n`;
const settings = { on: true, minGroup: 3, top: 3, embeddings: "off", tools: true, skills: true, docs: true, skillBodyBytes: 4000 };
const active = ["read", "bash", "edit", P.TOOL, ...tools.map(t => t.name)];
const b = P.build([block0, block1], tools, active, skills, settings);
out.changed = b.changed;
out.blocks = b.blocks;
out.note = b.note;
out.known = [...b.known].sort();
const r = (q: string, kind?: string) => b.index.rank(q, kind).slice(0, 3).map(x => x.item.kind + ":" + (x.item.kind === "doc" ? path.basename(x.item.name) : x.item.title));
out.rank = {
  firing: r("which grafana alert rules are firing in folder Storage", "tool"),
  prom: r("query prometheus netapp_volume_used_percent", "tool"),
  relnotes: r("release notes for version 2.4.0", "skill"),
  port: r("which port does billing listen on in staging", "doc"),
  any: r("cpu limit for a small service", "any"),
};
out.search = P.renderResults(b.index.rank("alert rules firing", "tool"), 2, 4000, "alert rules firing");
out.searchSkill = P.renderResults(b.index.rank("release notes", "skill"), 2, 4000, "release notes");
out.tokenize = P.tokenize("queryPrometheus list_alert_rules Queries the volumes");
out.summary = P.summarize(graf.map(t => t.mcpToolName), ["grafana"]);
out.refdoc = {
  docs: P.isReferenceDoc("/b/docs/x.md", "# x"), rules: P.isReferenceDoc("/b/rules/x.md", "# x"),
  main: P.isReferenceDoc("/b/docs/main.md", "x"), always: P.isReferenceDoc("/b/docs/x.md", "---\nalways: true\n---\nx"),
  marked: P.isReferenceDoc("/b/notes/x.md", "---\nsmart-picker: search\n---\nx"), plain: P.isReferenceDoc("/b/notes/x.md", "x"),
};
out.notice = P.filterMountNotice("<system-notice>\nTool command inventory changed.\nAvailable tools. x\n- `mcp__grafana_query_prometheus` — Q\n- `mcp__nas_list_volumes` — V\nRun `<tool-name> --help` before first use.\n</system-notice>", b.known);
// fail open: no search tool active -> nothing changes
out.noSearch = P.build([block0, block1], tools, active.filter(t => t !== P.TOOL), skills, settings).changed;
// big min-group: nothing grouped
out.bigMin = P.build([block0, block1], tools, active, skills, { ...settings, minGroup: 100 }).blocks.slice(0, 1)[0] === block0;
out.settingsDefault = P.settings().on;
out.instrSearch = P.renderResults(b.index.rank("quota magic word", "doc", "nas"), 1, 4000, "quota magic word");
out.instrNotice = P.shortenServerSections("<system-notice id=\"mcp-instructions\">\nMCP server instructions changed.\n\n### nas\n" + nasInstr + "</system-notice>", new Set(["nas"]), 800);
const manyRules = "Rules server.\n\n" + Array.from({ length: 60 }, (_, i) => `- Never touch volume vol${i} without a ticket.`).join("\n");
out.ruleCap = P.shortenServerSections("### nas\n" + manyRules, new Set(["nas"]), 800).text;
out.instrOff = P.build([block0, block1], tools, active, skills, { ...settings, instructions: false }).blocks[1].includes("Volume field 39");
out.lookup = {
  which: P.mcpLookupAnswer("which mcp__grafana_query_prometheus", tools),
  cmdv: P.mcpLookupAnswer("command -v mcp__nas_list_volumes 2>/dev/null", tools),
  unknown: P.mcpLookupAnswer("type mcp__nope_thing", tools),
  find: P.mcpLookupAnswer("find / -name 'mcp__*' 2>/dev/null | head", tools),
  lsgrep: P.mcpLookupAnswer("ls /usr/local/bin | grep mcp__", tools),
  run: P.mcpLookupAnswer("mcp__nas_list_volumes -j '{\"host\":\"nas01\"}'", tools),
  plain: P.mcpLookupAnswer("which python3", tools),
};
out.lookupDefault = P.settings().lookupHint;
fs.rmSync(skillsDir, { recursive: true, force: true });
console.log(JSON.stringify(out));
"""


def find_bun():
    for c in (os.environ.get("PAAS_TEST_BUN"), "/opt/paas/omp/bun", shutil.which("bun"), os.path.expanduser("~/.bun/bin/bun")):
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return None


def check_install(fails):
    inst = open(os.path.join(REPO, "addons", "omp", "install.sh")).read()
    if '"smart-picker = on|' not in inst:
        fails.append("install.sh: no smart-picker = on switch in extensions.conf")
    if '"methodOrder": ["shake", "handoff", "soft"]' not in inst:
        fails.append("install.sh: compaction.methodOrder does not start with shake")


def main():
    fails = []
    check_install(fails)
    bun = find_bun()
    if not bun:
        for f in fails:
            print("FAIL", f)
        print("bun not found: TypeScript checks skipped (install checks " + ("failed" if fails else "passed") + ")")
        return 1 if fails else 0
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "t.ts")
        with open(p, "w") as f:
            f.write(SCRIPT % {"ext": json.dumps(EXT)})
        env = dict(os.environ, PAAS_OMP_ETC=os.path.join(t, "etc"), OMP_AGENT_DIR=os.path.join(t, "agent"))
        env.pop("PAAS_OMP_SMART_PICKER", None)
        r = subprocess.run([bun, p], capture_output=True, text=True, timeout=120, env=env)
    if r.returncode:
        print(r.stdout, r.stderr)
        return 1
    o = json.loads(r.stdout.strip().splitlines()[-1])
    b0, b1 = o["blocks"]

    def ok(cond, what):
        if not cond:
            fails.append(what)

    ok(o["changed"], "build changed nothing")
    # tools: grafana (9 >= 3) grouped, nas (2) listed in full
    ok("- grafana: 9 tools (" in b1, "no grafana group line")
    ok("mcp__grafana_query_prometheus" not in b0 + b1, "a grafana command is still listed")
    ok("`mcp__nas_list_volumes`" in b0 + b1, "the small nas server lost its lines")
    ok("Additional mounted MCP tools omitted" not in b1, "omitted line kept although only grouped servers were cut")
    ok("### grafana\nGrafana." in b1, "short MCP server instructions changed")
    # long instructions: first paragraph and rule lines stay, the rest is behind search
    ok("### nas\nNAS clusters nas01-nas04 hold the team's file shares." in b1, "nas instructions lost their first paragraph")
    ok("Never delete a snapshot to free space; grow the volume." in b1, "a rule line of the instructions was taken out")
    ok("Volume field 39" not in b1 and "QZ-7731" not in b1, "long nas instructions still inlined")
    ok('[More of nas\'s instructions: `catalog_search` {"query": "<what you need>", "group": "nas"}]' in b1, "no search pointer for nas instructions")
    ok("QZ-7731" in o["instrSearch"], "instructions not found by search: " + o["instrSearch"][:200])
    ok("Volume field 39" not in o["instrNotice"]["text"] and "Never delete a snapshot" in o["instrNotice"]["text"] and len(o["instrNotice"]["docs"]) == 1,
       "omp's instructions notice not shortened")
    ok(len(o["ruleCap"]) < 1400 and "vol0 " in o["ruleCap"] and "vol59" not in o["ruleCap"] and "More rules and details" in o["ruleCap"],
       f"rule lines not capped ({len(o['ruleCap'])} chars)")
    ok(o["instrOff"], "smart-picker.instructions = off still cut the instructions")
    ok("`lsp` — LSP" in b0, "omp's own command lost")
    # skills: docs (3) grouped, kube (1) listed
    ok("- [skill set] docs: 3 skills (release-notes, adr, readme)" in b0 or "- [skill set] docs: 3 skills (adr, readme, release-notes)" in b0,
       "no docs skill set line: " + b0[b0.find("<skills>"):b0.find("</skills>")])
    ok("- release-notes: " not in b0, "release-notes still listed")
    ok("- resource-limits: CPU and memory" in b0, "the small skill set lost its line")
    ok("Matching skill → MUST read skill://<name> first." in b0, "the skills rule line changed")
    # docs: the imported reference doc is out, the rules and the guard stay word for word
    ok("|billing|18443|" not in b1, "the reference doc is still inlined")
    ok("[Reference docs of brain: 1 reference docs (Service catalog)" in b1, "no doc set note")
    ok("# Brain rules\n- Read the matching skill first.\n# Guard\nNever deploy on Fridays." in b1, "rules or guard changed")
    # ranking
    ok(o["rank"]["firing"][:1] == ["tool:alerting_rules_read"], f"firing -> {o['rank']['firing']}")
    ok(o["rank"]["prom"][:1] == ["tool:query_prometheus"], f"prom -> {o['rank']['prom']}")
    ok(o["rank"]["relnotes"][:1] == ["skill:release-notes"], f"relnotes -> {o['rank']['relnotes']}")
    ok(o["rank"]["port"][:1] == ["doc:service-catalog.md"], f"port -> {o['rank']['port']}")
    ok(o["rank"]["any"][:1] == ["skill:resource-limits"], f"any -> {o['rank']['any']}")
    ok("Usage (bash): mcp__grafana_alerting_rules_read -j" in o["search"] and "folder (string)" in o["search"], "tool usage missing")
    ok("RELNOTES {version}" in o["searchSkill"] and "skill://release-notes" in o["searchSkill"], "skill body / path missing")
    ok(o["tokenize"] == ["query", "prometheu", "alert", "rule", "query", "volume"] or o["tokenize"][:2] == ["query", "prometheus"],
       f"tokenize {o['tokenize']}")
    ok("prometheus" in o["summary"] and "alerting" in o["summary"] and "grafana" not in o["summary"], f"summary {o['summary']}")
    ok(o["refdoc"] == {"docs": True, "rules": False, "main": False, "always": False, "marked": True, "plain": False}, f"refdoc {o['refdoc']}")
    ok(o["notice"] == "", f"mount notice not emptied: {o['notice']!r}")
    ok(o["noSearch"] is False, "without the search tool the prompt must stay as omp made it")
    ok(o["bigMin"] is True, "min-group above every group must leave block 0 alone")
    ok(o["settingsDefault"] is True, "smart-picker is on by default (no switch in any file)")
    lk = o["lookup"]
    ok("Usage (bash): mcp__grafana_query_prometheus -j" in (lk["which"] or "") and "not files" in lk["which"], f"which lookup: {lk['which']!r}")
    ok("Usage (bash): mcp__nas_list_volumes" in (lk["cmdv"] or ""), f"command -v lookup: {lk['cmdv']!r}")
    ok("no MCP tool command `mcp__nope_thing`" in (lk["unknown"] or ""), f"unknown lookup: {lk['unknown']!r}")
    ok("catalog_search" in (lk["find"] or "") and "catalog_search" in (lk["lsgrep"] or ""), "find / ls | grep lookups not answered")
    ok(lk["run"] is None and lk["plain"] is None, "a real run or another command was answered as a lookup")
    ok(o["lookupDefault"] is False, "lookup-hint must stay off until the A/B shows it")
    for f in fails:
        print("FAIL", f)
    print(f"smart picker: {'FAILED' if fails else 'ok'} ({o['note']})")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
