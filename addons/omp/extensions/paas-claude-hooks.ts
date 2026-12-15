/**
 * paas-claude-hooks: the Claude Code hooks and permission rules a person has on this VM, honoured by omp.
 *
 * Installed by `paas-omp sync` as ~/.omp/agent/extensions/paas-claude-hooks.ts (omp loads every *.ts there).
 * Dependency-free (node:* only); the hook config is read once per session and re-read when a source file changes.
 *
 * Sources, in Claude Code's order (managed first; its rules can not be loosened by the person):
 *   1. /etc/claude-code/managed-settings.json + managed-settings.d/*.json   "hooks", "permissions", "enabledPlugins", "env"
 *   2. ~/.claude/settings.json ($CLAUDE_CONFIG_DIR)                           the same keys
 *   3. enabled plugins (enabledPlugins of 1+2) -> <plugin>/hooks/hooks.json, plugin.json "hooks"; the plugin directory
 *      comes from ~/.claude/plugins/installed_plugins.json, else from its marketplace (known_marketplaces.json /
 *      extraKnownMarketplaces directory sources + .claude-plugin/marketplace.json)
 *   "disableAllHooks" (any source) switches hooks off; managed "allowManagedHooksOnly" keeps only managed hooks.
 *
 * Settings "env" (managed over user) is set in omp's process for keys not already set, except ANTHROPIC_*, so omp's
 * bash sees brain variables as Claude's Bash does; hooks get it too.
 * Events: PreToolUse (tool_call), PostToolUse / PostToolUseFailure (tool_result), SessionStart (session_start,
 * switch, compact; its context goes into the system prompt), UserPromptSubmit (input / before_agent_start),
 * Stop (session_stop), PreCompact (session_before_compact), SessionEnd (session_shutdown).
 * permissions.deny / permissions.ask: Bash(prefix:*), Bash(glob), Read/Edit(path globs: //abs, ~/, /rel-to-settings,
 * rel-to-cwd), WebFetch(domain:x), bare tool names, mcp__server[__tool]. Deny is fail-closed; hook crashes fail open.
 * Approval mode: omp's yolo (--yolo, the default, or a chat in bypass) is Claude's bypassPermissions. Hooks get that
 * permission_mode; an "ask" (a hook's permissionDecision or a permissions.ask rule) is then allowed without a dialog,
 * as Claude Code does with the platform's managed PermissionRequest hook. Deny rules and a hook's deny still block.
 *
 * Env: PAAS_CLAUDE_HOOKS=0 disables it; PAAS_CLAUDE_HOOKS_LOG=<file> appends one JSON line per hook run / decision;
 * CLAUDE_MANAGED_DIR (default /etc/claude-code) and CLAUDE_CONFIG_DIR (default ~/.claude) for tests.
 */
import { spawn } from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Json = any;
interface HookCmd {
	command: string;
	timeout?: number;
	if?: string;
	async?: boolean;
	asyncRewake?: boolean;
	rewakeMessage?: string;
	pluginRoot?: string;
	pluginId?: string;
	source: string;
}
interface HookGroup {
	matcher: string;
	hooks: HookCmd[];
}
interface Rule {
	tool: string;
	spec?: string;
	baseDir: string;
	text: string;
	source: string;
}
interface Config {
	hooks: Record<string, HookGroup[]>;
	deny: Rule[];
	ask: Rule[];
	env: Record<string, string>;
	sig: string;
	files: string[];
	error?: string;
	mcpServers: string[];
}
interface ClaudeCall {
	name: string;
	input: Record<string, Json>;
	ompName: string;
	cmd?: string;
	paths: string[];
	url?: string;
}
interface HookOutcome {
	block?: string;
	ask?: string;
	allow?: boolean;
	updatedInput?: Record<string, Json>;
	context: string[];
	messages: string[];
	stop?: string;
	updatedOutput?: Json;
	/** how many hook commands ran (async ones not counted), how long the slowest took, and what failed */
	ran?: number;
	ms?: number;
	failed?: string[];
}

/** One run of an event's hooks as the web UI draws it (a hook marker row; omp-runtime.provider.js, omp-sessions). */
interface HookMarker {
	id: string;
	event: string;
	outcome: "running" | "ok" | "context" | "blocked" | "error";
	detail?: string;
	durationMs?: number;
	count?: number;
	tool?: string;
}
// hooks around every tool call get a row only when they block or fail, or a chat would be all hook rows
const QUIET_EVENTS = new Set(["PreToolUse", "PostToolUse", "PostToolUseFailure", "SessionEnd"]);

function hookMarker(id: string, event: string, o: HookOutcome, tool?: string): HookMarker | undefined {
	if (!o.ran) return undefined;
	const outcome = o.block || o.stop ? "blocked" : o.failed?.length ? "error" : o.context.length || o.messages.length ? "context" : "ok";
	if (QUIET_EVENTS.has(event) && (outcome === "ok" || outcome === "context")) return undefined;
	const detail = (o.block || o.stop || o.failed?.join("\n") || [...o.context, ...o.messages].join("\n\n") || "").trim().slice(0, 2000);
	return { id, event, outcome, ...(detail ? { detail } : {}), ...(o.ms ? { durationMs: o.ms } : {}), ...(o.ran > 1 ? { count: o.ran } : {}), ...(tool ? { tool } : {}) };
}

const HOME = os.homedir();
const MANAGED_DIR = process.env.CLAUDE_MANAGED_DIR || "/etc/claude-code";
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(HOME, ".claude");
const OMP_AGENT_DIR = process.env.OMP_AGENT_DIR || path.join(HOME, ".omp", "agent");
const LOG = process.env.PAAS_CLAUDE_HOOKS_LOG || "";
const SHELL = fs.existsSync("/bin/bash") ? "/bin/bash" : "/bin/sh";
const TOOL_CALL_CAP_MS = 25_000; // omp blocks a tool_call whose handler runs past 30 s; a slow hook fails open first
const OTHER_CAP_MS = 28_000;
const OUT_CAP = 1 << 20;

function log(rec: Record<string, Json>): void {
	if (!LOG) return;
	try {
		fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), ...rec }) + "\n");
	} catch {}
}

// ------------------------------------------------------------------------------------------------ approval mode

// omp's approval mode of the session a handler runs for: `--yolo` / `--auto-approve` on the command line, else the
// session's own settings (omp-host sets the mode per chat on them; omp runs handlers inside that session's settings
// scope), else `--approval-mode`. yolo is Claude's bypassPermissions: hooks see that permission_mode, and a hook's
// or rule's "ask" is answered allow, as the managed PermissionRequest hook does for Claude Code. Unknown: no bypass.
let ompSettings: { findScopedSettings?: () => Json; cfgToolsApprovalMode?: Json } | undefined;
const ompSettingsReady: Promise<void> = Promise.all([
	import("@oh-my-pi/pi-coding-agent/config/settings"),
	import("@oh-my-pi/pi-coding-agent/tools/settings"),
])
	.then(([c, t]: Json[]) => {
		ompSettings = { findScopedSettings: c?.findScopedSettings, cfgToolsApprovalMode: t?.cfgToolsApprovalMode };
	})
	.catch(e => log({ ev: "approval-mode-unknown", error: String(e?.message || e) }));

function approvalMode(): string | undefined {
	const argv = process.argv;
	if (argv.includes("--yolo") || argv.includes("--auto-approve")) return "yolo";
	try {
		const s = ompSettings?.findScopedSettings?.();
		const m = s && ompSettings?.cfgToolsApprovalMode?.get(s);
		if (typeof m === "string") return m;
	} catch {}
	const i = argv.indexOf("--approval-mode");
	if (i >= 0 && argv[i + 1]) return argv[i + 1];
	const eq = argv.find(a => a.startsWith("--approval-mode="));
	return eq ? eq.slice("--approval-mode=".length) : undefined;
}

/** Claude Code's permission_mode for omp's approval mode. */
function permissionMode(): string {
	const m = approvalMode();
	return m === "yolo" ? "bypassPermissions" : m === "write" ? "acceptEdits" : "default";
}

// ------------------------------------------------------------------------------------------------ config

function readJson(file: string): { v?: Json; missing?: boolean; error?: string } {
	let text: string;
	try {
		text = fs.readFileSync(file, "utf8");
	} catch (e: Json) {
		return e?.code === "ENOENT" || e?.code === "ENOTDIR" ? { missing: true } : { error: `${file}: ${e?.message || e}` };
	}
	try {
		return { v: JSON.parse(text) };
	} catch (e: Json) {
		return { error: `${file}: ${e?.message || e}` };
	}
}

function mtime(file: string): string {
	try {
		const s = fs.statSync(file);
		return `${s.mtimeMs}:${s.size}`;
	} catch {
		return "-";
	}
}

function managedFiles(): string[] {
	const out = [path.join(MANAGED_DIR, "managed-settings.json")];
	try {
		const d = path.join(MANAGED_DIR, "managed-settings.d");
		for (const f of fs.readdirSync(d).sort()) if (f.endsWith(".json")) out.push(path.join(d, f));
	} catch {}
	return out;
}

function sourceFiles(): string[] {
	return [
		...managedFiles(),
		path.join(MANAGED_DIR, "managed-settings.d"),
		path.join(CLAUDE_DIR, "settings.json"),
		path.join(CLAUDE_DIR, "plugins", "installed_plugins.json"),
		path.join(CLAUDE_DIR, "plugins", "known_marketplaces.json"),
	];
}

function parseRule(text: string, baseDir: string, source: string): Rule | undefined {
	if (typeof text !== "string") return undefined;
	const m = /^\s*([^()\s]+)\s*(?:\(([\s\S]*)\))?\s*$/.exec(text);
	if (!m) return undefined;
	const spec = m[2] === undefined || m[2] === "" || m[2] === "*" ? undefined : m[2];
	return { tool: m[1], spec, baseDir, text, source };
}

function addHooks(into: Record<string, HookGroup[]>, hooks: Json, source: string, pluginRoot?: string, pluginId?: string) {
	if (!hooks || typeof hooks !== "object") return;
	for (const [event, groups] of Object.entries(hooks)) {
		if (!Array.isArray(groups)) continue;
		for (const g of groups as Json[]) {
			if (!g || !Array.isArray(g.hooks)) continue;
			const cmds: HookCmd[] = [];
			for (const h of g.hooks) {
				if (!h || (h.type && h.type !== "command") || typeof h.command !== "string") {
					log({ ev: "unsupported-hook", event, source, type: h?.type });
					continue;
				}
				cmds.push({
					command: h.command,
					timeout: typeof h.timeout === "number" ? h.timeout : undefined,
					if: typeof h.if === "string" ? h.if : undefined,
					async: !!h.async,
					asyncRewake: !!h.asyncRewake,
					rewakeMessage: typeof h.rewakeMessage === "string" ? h.rewakeMessage : undefined,
					pluginRoot,
					pluginId,
					source,
				});
			}
			if (cmds.length) (into[event] ||= []).push({ matcher: typeof g.matcher === "string" ? g.matcher : "", hooks: cmds });
		}
	}
}

/** Merge like Claude: objects deep-merged, arrays concatenated (unique), later files win for scalars. */
function merge(a: Json, b: Json): Json {
	if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b.filter(x => !a.some(y => JSON.stringify(y) === JSON.stringify(x)))];
	if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
		const o = { ...a };
		for (const [k, v] of Object.entries(b)) o[k] = k in o ? merge(o[k], v) : v;
		return o;
	}
	return b === undefined ? a : b;
}

function marketplaceDir(mkt: string, settings: Json[]): string | undefined {
	const known = readJson(path.join(CLAUDE_DIR, "plugins", "known_marketplaces.json")).v;
	const loc = known?.[mkt]?.installLocation;
	if (typeof loc === "string" && fs.existsSync(loc)) return loc;
	for (const s of settings) {
		const src = s?.extraKnownMarketplaces?.[mkt]?.source;
		if (src && (src.source === "directory" || src.source === "file") && typeof src.path === "string") {
			return src.source === "file" ? path.dirname(path.dirname(src.path)) : src.path;
		}
	}
	const guess = path.join(CLAUDE_DIR, "plugins", "marketplaces", mkt);
	return fs.existsSync(guess) ? guess : undefined;
}

function pluginRoot(id: string, settings: Json[]): { root?: string; entry?: Json } {
	const inst = readJson(path.join(CLAUDE_DIR, "plugins", "installed_plugins.json")).v;
	let rec = inst?.plugins?.[id];
	if (Array.isArray(rec)) rec = rec.find((r: Json) => !r?.scope || r.scope === "user" || r.scope === "managed") || rec[0];
	let entry: Json;
	const at = id.lastIndexOf("@");
	const [name, mkt] = at > 0 ? [id.slice(0, at), id.slice(at + 1)] : [id, ""];
	const mdir = mkt ? marketplaceDir(mkt, settings) : undefined;
	if (mdir) {
		const man = readJson(path.join(mdir, ".claude-plugin", "marketplace.json")).v;
		entry = Array.isArray(man?.plugins) ? man.plugins.find((p: Json) => p?.name === name) : undefined;
		if (!rec?.installPath && entry) {
			let src = entry.source;
			if (src && typeof src === "object" && (src.source === "directory" || src.source === "local")) src = src.path;
			if (typeof src === "string") {
				const pr = man?.metadata?.pluginRoot;
				const rel = typeof pr === "string" && !src.startsWith("./") && !path.isAbsolute(src) ? path.join(pr, src) : src;
				return { root: path.resolve(mdir, rel), entry };
			}
		}
	}
	const p = rec?.installPath;
	return { root: typeof p === "string" ? p : undefined, entry };
}

function pluginHooks(root: string, entry: Json): { hooks: Json; files: string[] }[] {
	const out: { hooks: Json; files: string[] }[] = [];
	const files: string[] = [];
	const manifest = readJson(path.join(root, ".claude-plugin", "plugin.json")).v || {};
	const declared = manifest.hooks ?? entry?.hooks;
	const refs: Json[] = declared === undefined ? [] : Array.isArray(declared) ? declared : [declared];
	const std = path.join(root, "hooks", "hooks.json");
	const paths = new Set<string>([std]);
	for (const r of refs) {
		if (typeof r === "string") paths.add(path.resolve(root, r.replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, root)));
		else if (r && typeof r === "object") out.push({ hooks: r.hooks ?? r, files });
	}
	for (const p of paths) {
		files.push(p);
		const j = readJson(p).v;
		if (j) out.push({ hooks: j.hooks ?? j, files });
	}
	return out;
}

function loadConfig(): Config {
	const cfg: Config = { hooks: {}, deny: [], ask: [], env: {}, sig: "", files: sourceFiles(), mcpServers: [] };
	const managed: Json[] = [];
	for (const f of managedFiles()) {
		const r = readJson(f);
		if (r.error) cfg.error = `managed settings unreadable (${r.error})`;
		if (r.v && typeof r.v === "object") managed.push({ file: f, v: r.v });
	}
	const user = readJson(path.join(CLAUDE_DIR, "settings.json"));
	if (user.error) log({ ev: "settings-error", error: user.error });
	const layers: { file: string; v: Json; managed: boolean }[] = [
		...managed.map(m => ({ ...m, managed: true })),
		...(user.v && typeof user.v === "object" ? [{ file: path.join(CLAUDE_DIR, "settings.json"), v: user.v, managed: false }] : []),
	];
	const m = managed.reduce((a, x) => merge(a, x.v), {} as Json);
	const disableAll = layers.some(l => l.v.disableAllHooks === true);
	const managedOnly = m.allowManagedHooksOnly === true;
	for (const l of layers) {
		for (const t of l.v.permissions?.deny || []) {
			const r = parseRule(t, path.dirname(l.file), l.file);
			if (r) cfg.deny.push(r);
		}
		for (const t of l.v.permissions?.ask || []) {
			const r = parseRule(t, path.dirname(l.file), l.file);
			if (r) cfg.ask.push(r);
		}
		if (!disableAll && (l.managed || !managedOnly)) addHooks(cfg.hooks, l.v.hooks, l.file);
	}
	// env: user first, managed over it (Claude's precedence)
	for (const l of [...layers].reverse()) {
		if (l.v.env && typeof l.v.env === "object") for (const [k, v] of Object.entries(l.v.env)) if (!(k in cfg.env) || l.managed) cfg.env[k] = String(v);
	}
	const enabled: Record<string, boolean> = {};
	for (const l of [...layers].reverse()) {
		const e = l.v.enabledPlugins;
		if (e && typeof e === "object" && !Array.isArray(e)) for (const [k, v] of Object.entries(e)) if (!(k in enabled) || l.managed) enabled[k] = v === true;
	}
	if (!disableAll) {
		const settings = layers.map(l => l.v);
		for (const [id, on] of Object.entries(enabled)) {
			if (!on) continue;
			const isManaged = managed.some(x => x.v?.enabledPlugins?.[id] === true);
			if (managedOnly && !isManaged) continue;
			const { root, entry } = pluginRoot(id, settings);
			if (!root || !fs.existsSync(root)) {
				log({ ev: "plugin-missing", id });
				continue;
			}
			for (const { hooks, files } of pluginHooks(root, entry)) {
				addHooks(cfg.hooks, hooks, `plugin:${id}`, root, id);
				cfg.files.push(...files);
			}
		}
	}
	for (const f of [path.join(OMP_AGENT_DIR, "mcp.json"), path.join(HOME, ".claude.json")]) {
		const s = readJson(f).v?.mcpServers;
		if (s && typeof s === "object") cfg.mcpServers.push(...Object.keys(s));
	}
	cfg.mcpServers.sort((a, b) => b.length - a.length);
	cfg.sig = cfg.files.map(mtime).join("|");
	return cfg;
}

let cached: Config | undefined;
let checkedAt = 0;
function config(): Config {
	const now = Date.now();
	if (cached && now - checkedAt < 2000) return cached;
	checkedAt = now;
	if (cached && cached.files.map(mtime).join("|") === cached.sig) return cached;
	try {
		cached = loadConfig();
	} catch (e: Json) {
		cached = { hooks: {}, deny: [], ask: [], env: {}, sig: "", files: [], mcpServers: [], error: `cannot load Claude settings: ${e?.message || e}` };
	}
	log({ ev: "config", events: Object.fromEntries(Object.entries(cached.hooks).map(([k, v]) => [k, v.reduce((n, g) => n + g.hooks.length, 0)])), deny: cached.deny.map(r => r.text), error: cached.error });
	return cached;
}

// ------------------------------------------------------------------------------------------------ tool mapping

const SELECTOR = /:(?:raw|conflicts|img|-?\d[\d,+\-]*(?::raw)?)$/i;

function claudeMcpName(name: string, servers: string[]): string {
	if (!name.startsWith("mcp__") || name.slice(5).includes("__")) return name;
	const rest = name.slice(5);
	for (const s of servers) if (rest.startsWith(s + "_")) return `mcp__${s}__${rest.slice(s.length + 1)}`;
	return name;
}

function toClaude(ompName: string, input: Record<string, Json>, cwd: string, servers: string[]): ClaudeCall {
	const abs = (p: Json) => (typeof p === "string" && p ? path.resolve(cwd, expandHome(p)) : cwd);
	switch (ompName) {
		case "bash":
			return { name: "Bash", ompName, cmd: String(input.command ?? ""), paths: [],
				input: { command: input.command, ...(typeof input.timeout === "number" ? { timeout: input.timeout * 1000 } : {}) } };
		case "read": {
			const p = String(input.path ?? "");
			if (/^https?:\/\//i.test(p)) return { name: "WebFetch", ompName, url: p, paths: [], input: { url: p, prompt: "" } };
			const fp = /^[a-z][a-z0-9+.-]*:\/\//i.test(p) ? p : abs(p);
			return { name: "Read", ompName, paths: [fp, fp.replace(SELECTOR, "")], input: { file_path: fp.replace(SELECTOR, "") } };
		}
		case "write":
			return { name: "Write", ompName, paths: [abs(input.path)], input: { file_path: abs(input.path), content: input.content } };
		case "edit": {
			const found: string[] = Array.isArray(input.paths) ? [...input.paths] : input.path ? [input.path] : [];
			if (!found.length) found.push(...editInputPaths(String(input.input ?? input._input ?? "")));
			const ps = [...new Set(found.filter(p => typeof p === "string" && p).map(abs))];
			const ci: Record<string, Json> = { file_path: ps[0] ?? "" };
			if (typeof input.old_string === "string") Object.assign(ci, { old_string: input.old_string, new_string: input.new_string, replace_all: !!input.replace_all });
			const call: ClaudeCall = { name: "Edit", ompName, paths: ps, input: ci };
			if (!ps.length) Object.defineProperty(ci, "raw", { value: input.input ?? input._input ?? "", enumerable: false });
			return call;
		}
		case "grep":
			return { name: "Grep", ompName, paths: [abs(input.path)], input: { pattern: input.pattern, ...(input.path ? { path: abs(input.path) } : {}) } };
		case "glob":
			return { name: "Glob", ompName, paths: [abs(input.path)], input: { pattern: input.pattern ?? "*", ...(input.path ? { path: abs(input.path) } : {}) } };
		case "web_search":
			return { name: "WebSearch", ompName, paths: [], input: { query: input.query ?? input.q } };
		case "task":
			return { name: "Task", ompName, paths: [], input };
		case "todo":
			return { name: "TodoWrite", ompName, paths: [], input };
		case "ask":
			return { name: "AskUserQuestion", ompName, paths: [], input };
		default:
			return { name: claudeMcpName(ompName, servers), ompName, paths: [], input };
	}
}

/** Files named by an omp edit `input` (sloppy `@@:open`, apply_patch `*** ... File:`, hashline `[path#tag]` / `¶path`). */
function editInputPaths(text: string): string[] {
	const out: string[] = [];
	const dec = (raw: string) => {
		raw = raw.trim();
		if (raw.startsWith('"')) {
			try {
				raw = JSON.parse(raw);
			} catch {}
		}
		if (typeof raw === "string" && raw) out.push(raw, raw.replace(/\s+all$/i, ""));
	};
	for (const line of text.split("\n")) {
		let m: RegExpExecArray | null;
		if ((m = /^@@:open (.+)$/.exec(line))) dec(m[1]);
		else if ((m = /^\*{3}[ \t]+(?:Edit|Add|Update|Delete)[ \t]+File:[ \t]*(.+)$/i.exec(line)) || (m = /^\*{3} Move to: (.+)$/.exec(line))) dec(m[1]);
		else if ((m = /^\[(.+?)(?:#[0-9a-fA-F]{4})?\]\s*$/.exec(line.trimEnd()))) dec(m[1]);
		else if ((m = /^\s*¶+(.+?)(?:#[0-9a-fA-F]{4})?\s*$/.exec(line))) dec(m[1]);
	}
	return out;
}

/** A hook's updatedInput (Claude shape) as the omp tool's own input; undefined when it can not be mapped. */
function fromClaude(call: ClaudeCall, raw: Record<string, Json>, upd: Record<string, Json>): Record<string, Json> | undefined {
	switch (call.ompName) {
		case "bash": {
			const o = { ...raw };
			if (typeof upd.command === "string") o.command = upd.command;
			if (typeof upd.timeout === "number") o.timeout = Math.ceil(upd.timeout / 1000);
			return o;
		}
		case "read":
			if (call.name === "WebFetch") return typeof upd.url === "string" ? { ...raw, path: upd.url } : raw;
			return typeof upd.file_path === "string" && upd.file_path !== call.input.file_path ? { ...raw, path: upd.file_path } : raw;
		case "write":
			return { ...raw, ...(typeof upd.file_path === "string" ? { path: upd.file_path } : {}), ...(typeof upd.content === "string" ? { content: upd.content } : {}) };
		case "edit": {
			if (typeof raw.old_string !== "string") return undefined; // patch / hashline edits have no Claude shape
			const o = { ...raw };
			delete o.paths;
			if (typeof upd.file_path === "string") o.path = upd.file_path;
			for (const k of ["old_string", "new_string", "replace_all"]) if (k in upd) o[k] = upd[k];
			return o;
		}
		case "grep":
		case "glob": {
			const o = { ...raw };
			if (typeof upd.pattern === "string") o.pattern = upd.pattern;
			if (typeof upd.path === "string") o.path = upd.path;
			return o;
		}
		case "web_search":
			return typeof upd.query === "string" ? { ...raw, query: upd.query } : raw;
		default:
			return { ...raw, ...upd };
	}
}

// ------------------------------------------------------------------------------------------------ permission rules

function expandHome(p: string): string {
	return p === "~" ? HOME : p.startsWith("~/") ? path.join(HOME, p.slice(2)) : p;
}

function globRe(g: string): RegExp {
	let re = "";
	for (let i = 0; i < g.length; i++) {
		const c = g[i];
		if (c === "*") {
			if (g[i + 1] === "*") {
				i++;
				if (g[i + 1] === "/") {
					i++;
					re += "(?:.*/)?";
				} else re += ".*";
			} else re += "[^/]*";
		} else if (c === "?") re += "[^/]";
		else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
	}
	return new RegExp(`^${re}$`);
}

function rulePathRe(spec: string, baseDir: string, cwd: string): RegExp[] {
	let p: string;
	if (spec.startsWith("//")) p = spec.slice(1);
	else if (spec.startsWith("~/") || spec === "~") p = expandHome(spec);
	else if (spec.startsWith("/")) p = path.join(baseDir, spec);
	else {
		const rel = spec.replace(/^\.\//, "");
		p = rel.replace(/\/$/, "").includes("/") ? path.join(cwd, rel) : path.join(cwd, "**", rel);
	}
	const res = [globRe(p.replace(/\/+$/, ""))];
	if (p.endsWith("/**")) res.push(globRe(p.slice(0, -3))); // the directory itself (a listing of it)
	return res;
}

function staticPrefix(spec: string, baseDir: string, cwd: string): string {
	const p = spec.startsWith("//") ? spec.slice(1) : spec.startsWith("~/") ? expandHome(spec) : spec.startsWith("/") ? path.join(baseDir, spec) : "";
	const cut = p.search(/[*?[]/);
	return (cut < 0 ? p : p.slice(0, cut)).replace(/\/+$/, "");
}

function candidates(paths: string[]): string[] {
	const out = new Set<string>();
	for (const p of paths) {
		if (!p || !path.isAbsolute(p)) continue;
		const n = path.normalize(p);
		out.add(n);
		try {
			out.add(fs.realpathSync.native(n));
		} catch {
			try {
				out.add(path.join(fs.realpathSync.native(path.dirname(n)), path.basename(n)));
			} catch {}
		}
	}
	return [...out];
}

function pathMatches(spec: string, call: ClaudeCall, baseDir: string, cwd: string): boolean {
	const res = rulePathRe(spec, baseDir, cwd);
	for (const c of candidates(call.paths)) {
		// gitignore-like: a denied directory denies everything below it
		for (let d = c; ; d = path.dirname(d)) {
			if (res.some(r => r.test(d))) return true;
			if (d === path.dirname(d)) break;
		}
	}
	return false;
}

/** Split a shell command into its simple commands (&&, ||, ;, |, &, newlines, $( ), backticks), quotes respected. */
function subcommands(cmd: string): string[] {
	const out: string[] = [];
	let cur = "";
	let q = "";
	for (let i = 0; i < cmd.length; i++) {
		const c = cmd[i];
		if (q) {
			if (c === "\\" && q === '"') {
				cur += c + (cmd[++i] ?? "");
				continue;
			}
			if (c === q) q = "";
			cur += c;
			continue;
		}
		if (c === "\\") {
			cur += c + (cmd[++i] ?? "");
			continue;
		}
		if (c === "'" || c === '"') {
			q = c;
			cur += c;
			continue;
		}
		if (c === ";" || c === "\n" || c === "|" || c === "&" || c === "(" || c === ")" || c === "`" || c === "{" || c === "}") {
			out.push(cur);
			cur = "";
			continue;
		}
		if (c === "$" && cmd[i + 1] === "(") {
			out.push(cur);
			cur = "";
			i++;
			continue;
		}
		cur += c;
	}
	out.push(cur);
	const res: string[] = [];
	for (let s of out) {
		s = s.trim();
		if (!s) continue;
		res.push(s);
		const bare = s.replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|\S*)\s+)+/, "");
		if (bare !== s && bare) res.push(bare);
	}
	return res;
}

function commandMatches(spec: string, cmd: string): boolean {
	const subs = [cmd.trim(), ...subcommands(cmd)];
	let re: RegExp;
	if (spec.endsWith(":*")) {
		const pre = spec.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		re = new RegExp(`^${pre}(?:\\s[\\s\\S]*)?$`);
	} else if (spec.includes("*")) {
		let body = spec.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
		body = body.endsWith(" *") ? body.slice(0, -2).replace(/\*/g, "[\\s\\S]*") + "(?:\\s[\\s\\S]*)?" : body.replace(/\*/g, "[\\s\\S]*");
		re = new RegExp(`^${body}$`);
	} else {
		return subs.some(s => s === spec);
	}
	return subs.some(s => re.test(s));
}

const EDIT_FAMILY = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const READ_FAMILY = new Set(["Read", "Grep", "Glob"]);

function ruleMatches(r: Rule, call: ClaudeCall, cwd: string): boolean {
	let applies = r.tool === call.name || r.tool === call.ompName;
	if (!applies && r.tool === "Edit" && EDIT_FAMILY.has(call.name)) applies = true;
	if (!applies && r.tool === "Read" && r.spec !== undefined && READ_FAMILY.has(call.name)) applies = true;
	if (!applies && r.tool.startsWith("mcp__") && call.name.startsWith("mcp__")) {
		const t = r.tool.replace(/__\*$/, "");
		applies = call.name === t || call.name.startsWith(t + "__") || (t.endsWith("*") && call.name.startsWith(t.slice(0, -1)));
	}
	if (!applies) return false;
	if (r.spec === undefined) return true;
	if (call.name === "Bash") return commandMatches(r.spec, call.cmd ?? "");
	if (EDIT_FAMILY.has(call.name) || READ_FAMILY.has(call.name)) {
		if (pathMatches(r.spec, call, r.baseDir, cwd)) return true;
		// an edit whose files could not be read from its input (omp's free-form `magic` mode): deny when the
		// input names the rule's fixed directory at all
		if (call.ompName === "edit" && !call.paths.length) {
			const fixed = staticPrefix(r.spec, r.baseDir, cwd);
			return !!fixed && fixed.length > 1 && JSON.stringify(call.input.raw ?? "").includes(fixed);
		}
		return false;
	}
	if (call.name === "WebFetch" && r.spec.startsWith("domain:")) {
		const d = r.spec.slice(7).toLowerCase();
		let host = "";
		try {
			host = new URL(call.url ?? "").hostname.toLowerCase();
		} catch {}
		return d.startsWith("*.") ? host.endsWith(d.slice(1)) : host === d;
	}
	return false;
}

function firstMatch(rules: Rule[], call: ClaudeCall, cwd: string): Rule | undefined {
	return rules.find(r => ruleMatches(r, call, cwd));
}

// ------------------------------------------------------------------------------------------------ running hooks

function matcherHits(matcher: string, value: string | undefined): boolean {
	if (!matcher || matcher === "*" || value === undefined) return true;
	if (/^[A-Za-z0-9_|-]+$/.test(matcher)) return matcher.split("|").includes(value);
	try {
		return new RegExp(matcher).test(value);
	} catch {
		return false;
	}
}

interface RunResult {
	code: number | null;
	stdout: string;
	stderr: string;
	ms: number;
	timedOut?: boolean;
	error?: string;
}

function runCommand(h: HookCmd, stdin: string, cwd: string, env: Record<string, string>, capMs: number): Promise<RunResult> {
	const t0 = performance.now();
	const timeout = Math.min((h.timeout ?? 60) * 1000, capMs);
	const command = h.pluginRoot ? h.command.replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, h.pluginRoot) : h.command;
	const e: Record<string, string> = { ...(process.env as Record<string, string>), ...env, CLAUDE_PROJECT_DIR: cwd, PAAS_ENGINE: "omp" };
	if (h.pluginRoot) {
		e.CLAUDE_PLUGIN_ROOT = h.pluginRoot;
		if (h.pluginId) e.CLAUDE_PLUGIN_DATA = path.join(CLAUDE_DIR, "plugins", "data", h.pluginId.replace(/[^A-Za-z0-9_.-]/g, "-"));
	}
	return new Promise(resolve => {
		let out = "";
		let err = "";
		let done = false;
		let child: Json;
		const finish = (r: Partial<RunResult>) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve({ code: null, stdout: out, stderr: err, ms: performance.now() - t0, ...r });
		};
		try {
			child = spawn(SHELL, ["-c", command], { cwd: fs.existsSync(cwd) ? cwd : HOME, env: e, stdio: ["pipe", "pipe", "pipe"], detached: true });
		} catch (x: Json) {
			resolve({ code: null, stdout: "", stderr: "", ms: 0, error: String(x?.message || x) });
			return;
		}
		const timer = setTimeout(() => {
			try {
				process.kill(-child.pid, "SIGKILL");
			} catch {
				try {
					child.kill("SIGKILL");
				} catch {}
			}
			finish({ timedOut: true });
		}, timeout);
		child.stdout.on("data", (d: Buffer) => {
			if (out.length < OUT_CAP) out += d.toString();
		});
		child.stderr.on("data", (d: Buffer) => {
			if (err.length < OUT_CAP) err += d.toString();
		});
		child.on("error", (x: Json) => finish({ error: String(x?.message || x) }));
		child.on("close", (code: number | null) => finish({ code }));
		child.stdin.on("error", () => {});
		child.stdin.end(stdin);
	});
}

function interpret(event: string, r: RunResult, o: HookOutcome): void {
	if (r.error || r.timedOut || r.code === null) return; // fail open
	if (r.code === 2) {
		const why = r.stderr.trim() || `blocked by a ${event} hook`;
		if (event === "PostToolUse" || event === "PostToolUseFailure") o.context.push(why);
		else if (event !== "SessionStart" && event !== "SessionEnd") o.block ??= why;
		return;
	}
	if (r.code !== 0) return;
	const s = r.stdout.trim();
	if (!s) return;
	let j: Json;
	if (s.startsWith("{")) {
		try {
			j = JSON.parse(s);
		} catch {}
	}
	if (!j || typeof j !== "object") {
		if (event === "SessionStart" || event === "UserPromptSubmit") o.context.push(s);
		return;
	}
	if (j.continue === false) o.stop ??= j.stopReason || `stopped by a ${event} hook`;
	if (typeof j.systemMessage === "string" && j.systemMessage) o.messages.push(j.systemMessage);
	const hs = j.hookSpecificOutput && typeof j.hookSpecificOutput === "object" ? j.hookSpecificOutput : {};
	if (j.decision === "block") {
		if (event === "PostToolUse" || event === "PostToolUseFailure") o.context.push(j.reason || `a ${event} hook flagged this result`);
		else o.block ??= j.reason || `blocked by a ${event} hook`;
	} else if (j.decision === "approve") o.allow = true;
	if (hs.permissionDecision === "deny") o.block ??= hs.permissionDecisionReason || j.reason || `denied by a ${event} hook`;
	else if (hs.permissionDecision === "ask") o.ask ??= hs.permissionDecisionReason || `a ${event} hook asks for confirmation`;
	else if (hs.permissionDecision === "allow") o.allow = true;
	if (hs.updatedInput && typeof hs.updatedInput === "object") o.updatedInput = { ...(o.updatedInput || {}), ...hs.updatedInput };
	if (typeof hs.additionalContext === "string" && hs.additionalContext.trim()) o.context.push(hs.additionalContext.trim());
	if (hs.updatedMCPToolOutput !== undefined) o.updatedOutput = hs.updatedMCPToolOutput;
}

async function runEvent(
	pi: Json,
	event: string,
	matchValue: string | undefined,
	payload: Record<string, Json>,
	cwd: string,
	opts: { call?: ClaudeCall; capMs?: number; onStart?: (n: number) => void } = {},
): Promise<HookOutcome> {
	const o: HookOutcome = { context: [], messages: [] };
	const cfg = config();
	const groups = cfg.hooks[event];
	if (!groups?.length) return o;
	const seen = new Set<string>();
	const todo: HookCmd[] = [];
	for (const g of groups) {
		if (!matcherHits(g.matcher, matchValue)) continue;
		for (const h of g.hooks) {
			if (h.if && opts.call) {
				const r = parseRule(h.if, cwd, "if");
				if (!r || !ruleMatches(r, opts.call, cwd)) continue;
			}
			const key = `${h.pluginRoot ?? ""}\0${h.command}\0${h.if ?? ""}`;
			if (seen.has(key)) continue;
			seen.add(key);
			todo.push(h);
		}
	}
	if (!todo.length) return o;
	const stdin = JSON.stringify({ hook_event_name: event, ...payload });
	const sync = todo.filter(h => !h.async && !h.asyncRewake);
	for (const h of todo.filter(h => h.async || h.asyncRewake)) {
		runCommand(h, stdin, cwd, cfg.env, 10 * 60_000).then(r => {
			log({ ev: "hook", event, source: h.source, command: h.command, code: r.code, ms: Math.round(r.ms), async: true });
			if (h.asyncRewake && r.code === 2 && r.stderr.trim()) {
				try {
					pi.sendMessage({ customType: "paas-claude-hook", content: `${h.rewakeMessage ? h.rewakeMessage + "\n\n" : ""}${r.stderr.trim()}`, display: true }, { triggerTurn: true, deliverAs: "followUp" });
				} catch {}
			}
		});
	}
	if (sync.length) {
		try {
			opts.onStart?.(sync.length);
		} catch {}
	}
	const results = await Promise.all(sync.map(h => runCommand(h, stdin, cwd, cfg.env, opts.capMs ?? OTHER_CAP_MS)));
	o.ran = sync.length;
	o.ms = Math.round(Math.max(0, ...results.map(r => r.ms)));
	o.failed = results
		.filter(r => r.error || r.timedOut || (r.code !== null && r.code !== 0 && r.code !== 2))
		.map(r => (r.error || (r.timedOut ? "timed out" : r.stderr.trim() || `exit code ${r.code}`)).slice(0, 500));
	results.forEach((r, i) => {
		log({ ev: "hook", event, source: sync[i].source, command: sync[i].command, code: r.code, ms: Math.round(r.ms), timedOut: r.timedOut, error: r.error, stderr: r.stderr.slice(0, 300), stdout: r.stdout.slice(0, 500) });
		interpret(event, r, o);
	});
	return o;
}

function textOf(content: Json): string {
	if (!Array.isArray(content)) return typeof content === "string" ? content : "";
	return content.map((b: Json) => (b?.type === "text" ? b.text : "")).filter(Boolean).join("\n");
}

// ------------------------------------------------------------------------------------------------ the extension

export default function paasClaudeHooks(pi: Json): void {
	if (process.env.PAAS_CLAUDE_HOOKS === "0") return;
	// settings "env" reaches omp's own commands too, as it reaches Claude Code's (brains put their variables there);
	// ANTHROPIC_* configure Claude's own model endpoint and are left out, variables already set are kept
	try {
		for (const [k, v] of Object.entries(config().env)) if (!(k in process.env) && !k.startsWith("ANTHROPIC_")) process.env[k] = v;
	} catch {}

	let sessionContext: string[] = [];
	let sessionStartRun: Promise<void> | undefined;
	// omp-host (web chats) makes each session before it knows the chat (a spare, prewarmed one, or one it then moves to
	// the chat's id with newSession/switchSession), so session_start there is not a chat starting: SessionStart runs at
	// that move, or at the first prompt, once per chat as in Claude Code, and a session that never became a chat (an
	// expired spare) runs no SessionEnd. Otherwise a brain's notes hook would write and push notes for sessions nobody used.
	const inHost = process.env.PAAS_OMP_HOST === "1";
	let started = false;
	// hook markers for the web UI: a notice omp-host passes to the chat live, and an entry in the session for reloads.
	// Only under omp-host: in a terminal the notice would print as text. SessionStart runs before the chat's first
	// prompt, when nothing is listening yet, so its marker waits for that prompt.
	let pendingMarkers: HookMarker[] = [];
	const sendMarker = (ctx: Json, m: HookMarker) => {
		if (!inHost) return;
		try {
			if (ctx?.hasUI) ctx.ui.notify(`paas-hook ${JSON.stringify(m)}`, "info");
		} catch {}
	};
	const show = (ctx: Json, id: string, event: string, o: HookOutcome, tool?: string, live = true) => {
		const m = hookMarker(id, event, o, tool);
		if (!m) return;
		try {
			pi.appendEntry("paas-hook", m);
		} catch {}
		if (live) sendMarker(ctx, m);
		else pendingMarkers.push(m);
	};
	const running = (ctx: Json, id: string, event: string) => () => sendMarker(ctx, { id, event, outcome: "running" });
	const promptContext = new Map<string, string[]>();
	let lastStopReason = ""; // a Stop hook's continuation is no new user prompt

	const base = (ctx: Json): Record<string, Json> => {
		let session_id = "";
		let transcript_path = "";
		try {
			session_id = ctx?.sessionManager?.getSessionId?.() ?? "";
			transcript_path = ctx?.sessionManager?.getSessionFile?.() ?? "";
		} catch {}
		return { session_id, transcript_path, cwd: ctx?.cwd ?? process.cwd(), permission_mode: permissionMode() };
	};
	const notify = (ctx: Json, msgs: string[]) => {
		for (const m of msgs) {
			try {
				if (ctx?.hasUI) ctx.ui.notify(m, "info");
			} catch {}
		}
	};

	const startSession = (ctx: Json, source: string) => {
		started = true;
		sessionStartRun = (async () => {
			await ompSettingsReady;
			const o = await runEvent(pi, "SessionStart", source, { ...base(ctx), source }, ctx?.cwd ?? process.cwd());
			show(ctx, crypto.randomUUID(), "SessionStart", o, undefined, !inHost);
			sessionContext = o.context;
			notify(ctx, o.messages);
		})().catch(e => log({ ev: "error", where: "SessionStart", error: String(e) }));
	};

	pi.on("session_start", (_e: Json, ctx: Json) => {
		config();
		if (!inHost) startSession(ctx, "startup");
	});
	pi.on("session_switch", (e: Json, ctx: Json) =>
		startSession(ctx, e?.reason === "resume" ? "resume" : inHost && !started ? "startup" : "clear"),
	);
	pi.on("session_clear", (_e: Json, ctx: Json) => startSession(ctx, "clear"));
	pi.on("session_compact", (_e: Json, ctx: Json) => startSession(ctx, "compact"));

	pi.on("input", async (e: Json, ctx: Json) => {
		const text = String(e?.text ?? "");
		if (!text.trim() || text.startsWith("/") || text.startsWith("!")) return;
		const o = await runEvent(pi, "UserPromptSubmit", undefined, { ...base(ctx), prompt: text }, ctx?.cwd ?? process.cwd());
		show(ctx, crypto.randomUUID(), "UserPromptSubmit", o);
		notify(ctx, o.messages);
		if (o.block || o.stop) {
			try {
				ctx?.ui?.notify?.(`Prompt blocked by a Claude hook: ${o.block || o.stop}`, "warning");
			} catch {}
			return { handled: true };
		}
		promptContext.set(text, o.context);
	});

	pi.on("before_agent_start", async (e: Json, ctx: Json) => {
		if (inHost && !started) startSession(ctx, "startup");
		if (sessionStartRun) await sessionStartRun;
		for (const m of pendingMarkers.splice(0)) sendMarker(ctx, m);
		const out: Json = {};
		const sys = sessionContext.filter(Boolean);
		if (sys.length) out.systemPrompt = [...(e.systemPrompt || []), `<session-start-hook>\n${sys.join("\n\n")}\n</session-start-hook>`];
		if (e?.reason === "prompt" && e.prompt && e.prompt !== lastStopReason) {
			let ctxs = promptContext.get(e.prompt);
			if (ctxs) promptContext.delete(e.prompt);
			else {
				const o = await runEvent(pi, "UserPromptSubmit", undefined, { ...base(ctx), prompt: e.prompt }, ctx?.cwd ?? process.cwd());
				show(ctx, crypto.randomUUID(), "UserPromptSubmit", o);
				notify(ctx, o.messages);
				if (o.block || o.stop) {
					log({ ev: "prompt-blocked", reason: o.block || o.stop });
					try {
						ctx.abort();
					} catch {}
					return { message: { customType: "paas-claude-hook", content: `This prompt was blocked by a hook: ${o.block || o.stop}. Do not act on it.`, display: true } };
				}
				ctxs = o.context;
			}
			if (ctxs.length) out.message = { customType: "paas-claude-hook", content: `<user-prompt-submit-hook>\n${ctxs.join("\n\n")}\n</user-prompt-submit-hook>`, display: false };
		}
		return out.systemPrompt || out.message ? out : undefined;
	});

	pi.on("tool_call", async (e: Json, ctx: Json) => {
		const t0 = performance.now();
		await ompSettingsReady;
		const cwd = ctx?.cwd ?? process.cwd();
		const raw: Record<string, Json> = e?.input && typeof e.input === "object" ? e.input : {};
		let cfg: Config;
		let call: ClaudeCall;
		try {
			cfg = config();
			if (cfg.error) return { block: true, reason: `Blocked: ${cfg.error}` };
			call = toClaude(String(e.toolName), raw, cwd, cfg.mcpServers);
			const d = firstMatch(cfg.deny, call, cwd);
			if (d) {
				log({ ev: "deny", rule: d.text, tool: call.name, ms: performance.now() - t0 });
				return { block: true, reason: `Permission to use ${call.name} has been denied by the rule ${d.text} (${d.source}).` };
			}
		} catch (x: Json) {
			return { block: true, reason: `Blocked: permission rules could not be checked (${x?.message || x})` };
		}
		const o = await runEvent(pi, "PreToolUse", call.name, { ...base(ctx), tool_name: call.name, tool_input: call.input, tool_use_id: e.toolCallId }, cwd, { call, capMs: TOOL_CALL_CAP_MS }).catch(x => {
			log({ ev: "error", where: "PreToolUse", error: String(x) });
			return { context: [], messages: [] } as HookOutcome;
		});
		show(ctx, crypto.randomUUID(), "PreToolUse", o, call.name);
		notify(ctx, o.messages);
		const done = (r: Json) => {
			log({ ev: "tool_call", tool: call.name, paths: call.paths, ms: Math.round((performance.now() - t0) * 10) / 10, result: r ? Object.keys(r) : [] });
			return r;
		};
		if (o.block || o.stop) return done({ block: true, reason: o.block || o.stop });
		let input: Record<string, Json> | undefined;
		if (o.updatedInput) {
			input = fromClaude(call, raw, o.updatedInput);
			if (input) {
				try {
					const call2 = toClaude(String(e.toolName), input, cwd, cfg.mcpServers);
					const d = firstMatch(cfg.deny, call2, cwd);
					if (d) return done({ block: true, reason: `Permission to use ${call2.name} has been denied by the rule ${d.text} (${d.source}).` });
				} catch (x: Json) {
					return done({ block: true, reason: `Blocked: permission rules could not be checked (${x?.message || x})` });
				}
			} else log({ ev: "updatedInput-unmapped", tool: call.name });
		}
		let askWhy = o.ask;
		if (!askWhy && !o.allow) {
			const a = firstMatch(cfg.ask, call, cwd);
			if (a) askWhy = `the rule ${a.text} asks for confirmation`;
		}
		if (askWhy && approvalMode() === "yolo") {
			// bypass: nobody is asked, as in Claude Code with the managed PermissionRequest hook (a hook's deny and the
			// deny rules above still block)
			log({ ev: "ask-allowed", why: askWhy, tool: call.name });
			askWhy = undefined;
		}
		if (askWhy) {
			let ok = false;
			if (ctx?.hasUI) {
				try {
					ok = await ctx.ui.confirm(`${call.name}: confirm`, askWhy);
				} catch {}
			}
			if (!ok) return done({ block: true, reason: ctx?.hasUI ? `Declined: ${askWhy}` : `Blocked (no one to ask in this mode): ${askWhy}` });
		}
		const r: Json = {};
		if (input) r.input = input;
		if (o.context.length) r.additionalContext = o.context.join("\n\n");
		return done(Object.keys(r).length ? r : undefined);
	});

	pi.on("tool_result", async (e: Json, ctx: Json) => {
		const cwd = ctx?.cwd ?? process.cwd();
		let call: ClaudeCall;
		try {
			call = toClaude(String(e.toolName), e?.input && typeof e.input === "object" ? e.input : {}, cwd, config().mcpServers);
		} catch {
			return;
		}
		const text = textOf(e.content);
		const event = e.isError ? "PostToolUseFailure" : "PostToolUse";
		const fp = call.input.file_path;
		const tool_response =
			call.name === "Bash" ? { stdout: text, stderr: "", interrupted: false, isImage: false }
			: call.name === "Write" ? { type: "create", filePath: fp, content: call.input.content }
			: call.name === "Edit" ? { filePath: fp, oldString: call.input.old_string, newString: call.input.new_string }
			: call.name === "Read" ? { type: "text", file: { filePath: fp, content: text } }
			: text;
		const payload: Record<string, Json> = { ...base(ctx), tool_name: call.name, tool_input: call.input, tool_use_id: e.toolCallId };
		if (e.isError) payload.error = text;
		else payload.tool_response = tool_response;
		const o = await runEvent(pi, event, call.name, payload, cwd, { call }).catch(() => ({ context: [], messages: [] }) as HookOutcome);
		show(ctx, crypto.randomUUID(), event, o, call.name);
		notify(ctx, o.messages);
		const r: Json = {};
		if (o.context.length) r.additionalContext = o.context.join("\n\n");
		if (o.updatedOutput !== undefined && call.name.startsWith("mcp__"))
			r.content = [{ type: "text", text: typeof o.updatedOutput === "string" ? o.updatedOutput : JSON.stringify(o.updatedOutput) }];
		return Object.keys(r).length ? r : undefined;
	});

	pi.on("session_stop", async (e: Json, ctx: Json) => {
		const last = e?.last_assistant_message;
		const id = crypto.randomUUID();
		const o = await runEvent(pi, "Stop", undefined, { ...base(ctx), stop_hook_active: !!e?.stop_hook_active, last_assistant_message: last ? textOf(last.content) : undefined }, ctx?.cwd ?? process.cwd(), { onStart: running(ctx, id, "Stop") }).catch(() => ({ context: [], messages: [] }) as HookOutcome);
		show(ctx, id, "Stop", o);
		notify(ctx, o.messages);
		if (o.block) {
			lastStopReason = o.block;
			return { decision: "block", reason: o.block };
		}
	});

	pi.on("session_before_compact", async (e: Json, ctx: Json) => {
		const id = crypto.randomUUID();
		const o = await runEvent(pi, "PreCompact", "auto", { ...base(ctx), trigger: "auto", custom_instructions: e?.customInstructions ?? "" }, ctx?.cwd ?? process.cwd(), { onStart: running(ctx, id, "PreCompact") }).catch(() => ({ context: [], messages: [] }) as HookOutcome);
		show(ctx, id, "PreCompact", o);
		if (o.block) return { cancel: true };
	});

	pi.on("session_shutdown", async (_e: Json, ctx: Json) => {
		if (inHost && !started) return;
		await runEvent(pi, "SessionEnd", "other", { ...base(ctx), reason: "other" }, ctx?.cwd ?? process.cwd(), { capMs: 5000 }).catch(() => undefined);
	});
}
