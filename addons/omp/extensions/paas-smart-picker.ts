/**
 * paas-smart-picker: start sessions with less context. Big groups of MCP tools, skills and brain reference docs are
 * shown as ONE line each (name, count, short summary) instead of one line per item, and the model finds what it needs
 * with one tool, `catalog_search`, which returns the best matches with their full usage (an MCP tool's command and
 * argument schema, a skill's description, path and instructions, a doc's best passage and path).
 *
 * What stays in full from the start: every context file (AGENTS.md / CLAUDE.md and what they import: the person's and
 * the brains' rules, a brain's rules/main.md), except imported reference docs (below); small groups (fewer than
 * `min-group` items); omp's own tools; MCP server instructions; hooks are not touched. What goes behind search:
 *   - tools:  MCP tools that omp mounts as bash commands (tools.commands, omp's default), grouped per MCP server;
 *   - skills: skills grouped per plugin (or per skills folder);
 *   - docs:   files imported into the context files (@path) that live in a docs/, doc/, reference(s)/, knowledge/ or
 *             kb/ folder, or whose front matter says `smart-picker: search`; never a CLAUDE.md, AGENTS.md, main.md,
 *             anything in a rules/ folder or with `always: true` / `smart-picker: always` in its front matter. Docs
 *             in a plugin's docs/ or references/ folder are searchable too (they were never in the prompt).
 *
 * Ranking: BM25 over names, descriptions, argument names and text (built in). When the model's LiteLLM serves an
 * embedding model (GET <baseUrl>/models: an id with "embed" in it, or LiteLLM's /model/info with mode "embedding"),
 * embeddings are fused with BM25 (reciprocal rank fusion); vectors are cached per item text hash in
 * ~/.omp/agent/cache/paas-smart-picker/. Only the model's own base URL is called, and only for the provider paas
 * installs (litellm) or an explicitly named embedding model. Any failure -> BM25.
 *
 * Safe by construction: the prompt is changed only after the index is built, and only the lines of items that are in
 * the index are taken out; any error leaves omp's prompt exactly as it was (the full catalog).
 *
 * Switch (ON by default): `smart-picker = on|off` in /etc/paas/omp/extensions.conf (team) or
 * ~/.omp/agent/paas-extensions.conf (person, wins), PAAS_OMP_SMART_PICKER=on|off in the environment (wins). Tunables:
 *   smart-picker.min-group   = 8      groups with fewer items stay listed in full
 *   smart-picker.top         = 5      results per search
 *   smart-picker.embeddings  = auto   auto | off | <embedding model id>
 *   smart-picker.tools / .skills / .docs = on   what may go behind search
 *   smart-picker.instructions = on         long MCP server instructions: rule lines and the first paragraph stay,
 *   smart-picker.instructions-max = 800    the rest is found with catalog_search (over this many characters)
 *   smart-picker.lookup-hint = off         on: a bash call that looks for an MCP tool command on disk (`which mcp__x`,
 *                                          `type`, `command -v`, `find / -name 'mcp__*'`) is answered with how to run it
 *                                          instead: those commands live only inside omp's bash tool, so a lookup
 *                                          always fails and costs the model a step or two. No prompt change. Off until
 *                                          the A/B (scripts/ab-engines.py arm omp:mcp-lookup-hint) shows it on the
 *                                          real model
 * /paas-picker shows the state. Off: only that command is registered; no tool, no prompt change.
 * Dependency-free (node:* only).
 */
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Json = any;
const NAME = "smart-picker";
export const TOOL = "catalog_search";

// --- switches: shared format of paas's omp extensions (key = value lines, # comments) ---------------------------
function confFiles(): string[] {
	const etc = process.env.PAAS_OMP_ETC || "/etc/paas/omp";
	return [path.join(etc, "extensions.conf"), path.join(agentDir(), "paas-extensions.conf")];
}
function agentDir(): string {
	return process.env.OMP_AGENT_DIR || process.env.PI_CODING_AGENT_DIR || path.join(os.homedir(), ".omp", "agent");
}
function readConf(): Record<string, string> {
	const out: Record<string, string> = {};
	for (const f of confFiles()) {
		let text = "";
		try {
			text = fs.readFileSync(f, "utf8");
		} catch {
			continue;
		}
		for (const raw of text.split("\n")) {
			const line = raw.replace(/#.*/, "").trim();
			const i = line.indexOf("=");
			if (i > 0) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
		}
	}
	return out;
}
function conf(c: Record<string, string>, key: string, def: string): string {
	return process.env["PAAS_OMP_" + key.toUpperCase().replace(/[^A-Z0-9]+/g, "_")] ?? c[key] ?? def;
}
const isOn = (v: string) => /^(1|on|true|yes|enabled?)$/i.test(v.trim());
function num(c: Record<string, string>, key: string, def: number): number {
	const n = Number(conf(c, key, String(def)));
	return Number.isFinite(n) && n >= 1 ? Math.floor(n) : def;
}

export interface Settings {
	on: boolean;
	minGroup: number;
	top: number;
	embeddings: string;
	tools: boolean;
	skills: boolean;
	docs: boolean;
	skillBodyBytes: number;
	instructions?: boolean;
	instructionsMax?: number;
	lookupHint?: boolean;
}
export function settings(): Settings {
	const c = readConf();
	return {
		on: isOn(conf(c, NAME, "on")),
		minGroup: num(c, `${NAME}.min-group`, 8),
		top: num(c, `${NAME}.top`, 5),
		embeddings: conf(c, `${NAME}.embeddings`, "auto").trim(),
		tools: isOn(conf(c, `${NAME}.tools`, "on")),
		skills: isOn(conf(c, `${NAME}.skills`, "on")),
		docs: isOn(conf(c, `${NAME}.docs`, "on")),
		skillBodyBytes: num(c, `${NAME}.skill-body-bytes`, 4000),
		instructions: isOn(conf(c, `${NAME}.instructions`, "on")),
		instructionsMax: num(c, `${NAME}.instructions-max`, 800),
		lookupHint: isOn(conf(c, `${NAME}.lookup-hint`, "off")),
	};
}

// --- text and BM25 -----------------------------------------------------------------------------------------------
const STOP = new Set(
	"a an and are as at be by can do does for from has have how i in into is it its of on or our please show tell that the their them then there these this to use using via was we what when where which who why will with you your write only answer txt file".split(
		" ",
	),
);
function stem(t: string): string {
	if (t.length > 4 && t.endsWith("ies")) return t.slice(0, -3) + "y";
	if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss") && !t.endsWith("us")) return t.slice(0, -1);
	return t;
}
/** Lowercase words of a text: camelCase and snake_case split, stop words dropped, plurals folded. Exported for tests. */
export function tokenize(s: string): string[] {
	const words = String(s ?? "")
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.toLowerCase()
		.split(/[^a-z0-9]+/);
	const out: string[] = [];
	for (const w of words) if (w.length > 1 && !STOP.has(w)) out.push(stem(w));
	return out;
}

/** Okapi BM25 over token lists. Exported for tests. */
export class Bm25 {
	private tf: Map<string, number>[] = [];
	private df = new Map<string, number>();
	private len: number[] = [];
	private avg = 1;
	constructor(
		docs: string[][],
		private k1 = 1.2,
		private b = 0.75,
	) {
		for (const d of docs) {
			const m = new Map<string, number>();
			for (const t of d) m.set(t, (m.get(t) ?? 0) + 1);
			for (const t of m.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
			this.tf.push(m);
			this.len.push(d.length);
		}
		this.avg = this.len.reduce((a, b) => a + b, 0) / Math.max(1, docs.length) || 1;
	}
	scores(query: string[]): number[] {
		const n = this.tf.length;
		const q = [...new Set(query)];
		return this.tf.map((m, i) => {
			let s = 0;
			for (const t of q) {
				const f = m.get(t);
				if (!f) continue;
				const df = this.df.get(t) ?? 0;
				const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
				s += (idf * f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * this.len[i]) / this.avg));
			}
			return s;
		});
	}
}

// --- the index ---------------------------------------------------------------------------------------------------
export type Kind = "tool" | "skill" | "doc";
export interface Item {
	kind: Kind;
	group: string; // MCP server, plugin / skills folder, doc set
	name: string; // command name, skill name, doc path
	title: string;
	text: string; // what is ranked (embedded)
	weightText: string; // ranked with more weight (names)
	tool?: Json;
	skill?: Json;
	doc?: { path: string; body: string };
}
export interface Group {
	kind: Kind;
	name: string;
	items: Item[];
	hidden: boolean; // taken out of the prompt (else: listed in full, still searchable)
}

/** Words that say nothing about what a group is for (verbs, filler); the rest of the item names make its summary. */
const GENERIC = new Set(
	"get list create update delete set add remove read write manage find search fetch run do make new one all by id ids info detail details describe show check".split(
		" ",
	),
);
/** A short summary of a group from its item names: the most frequent telling words. Exported for tests. */
export function summarize(names: string[], skipWords: string[] = [], max = 8): string {
	const skip = new Set(skipWords.flatMap(w => tokenize(w)));
	const freq = new Map<string, number>();
	for (const n of names)
		for (const t of new Set(tokenize(n.replace(/_/g, " ")))) {
			if (GENERIC.has(t) || skip.has(t) || t.length < 3 || /^\d+$/.test(t)) continue;
			freq.set(t, (freq.get(t) ?? 0) + 1);
		}
	const words = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
	return words.slice(0, max).join(", ") + (words.length > max ? ", …" : "");
}

function propsOf(schema: Json): [string, Json][] {
	const p = schema && typeof schema === "object" ? schema.properties : undefined;
	return p && typeof p === "object" ? Object.entries(p) : [];
}
function toolItem(t: Json): Item {
	const props = propsOf(t.parameters);
	return {
		kind: "tool",
		group: String(t.mcpServerName),
		name: t.name,
		title: t.mcpToolName || t.name,
		weightText: `${t.mcpToolName || t.name} ${t.mcpToolName || t.name}`,
		text: [t.mcpServerName, t.mcpToolName, t.description, ...props.map(([k, v]) => `${k} ${v?.description ?? ""}`)].join(" "),
		tool: t,
	};
}

/** How to run a mounted MCP tool: the command, an example and each argument. Exported for tests. */
export function toolUsage(t: Json): string {
	const props = propsOf(t.parameters);
	const req = new Set<string>(Array.isArray(t.parameters?.required) ? t.parameters.required : []);
	const example: Record<string, unknown> = {};
	for (const [k, v] of props) if (req.has(k)) example[k] = v?.type === "integer" || v?.type === "number" ? 0 : v?.type === "boolean" ? false : v?.type === "array" ? [] : v?.type === "object" ? {} : "…";
	const lines = [`Usage (bash): ${t.name} -j '${JSON.stringify(example)}'`];
	for (const [k, v] of props) {
		const type = Array.isArray(v?.enum) ? v.enum.map((x: unknown) => JSON.stringify(x)).join("|") : (v?.type ?? "any");
		lines.push(`  ${k} (${type}${req.has(k) ? ", required" : ""})${v?.description ? `: ${String(v.description).slice(0, 300)}` : ""}`);
	}
	if (!props.length) lines.push("  (no arguments)");
	return lines.join("\n");
}

function readText(p: string, max = 200_000): string {
	try {
		const st = fs.statSync(p);
		if (!st.isFile() || st.size > max) return "";
		return fs.readFileSync(p, "utf8");
	} catch {
		return "";
	}
}
function frontMatter(text: string): Record<string, string> {
	const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
	const out: Record<string, string> = {};
	if (!m) return out;
	for (const line of m[1].split("\n")) {
		const i = line.indexOf(":");
		if (i > 0) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
	}
	return out;
}
function stripFrontMatter(text: string): string {
	return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}
function docTitle(p: string, body: string): string {
	const h = /^#{1,3}\s+(.+)$/m.exec(stripFrontMatter(body));
	return h ? h[1].trim() : path.basename(p, path.extname(p));
}

// @imports as omp and Claude Code expand them (discovery/at-imports.ts): `@path` at line start or after a blank,
// relative to the importing file, ~/ for home; not inside code fences or `code spans`.
const AT_IMPORT = /(^|[ \t])@([./~A-Za-z0-9_-](?:\\ |[^\s])*)/g;
export function importsOf(file: string, text: string): string[] {
	const out: string[] = [];
	let fence = false;
	for (const raw of text.split("\n")) {
		if (/^\s*(```|~~~)/.test(raw)) {
			fence = !fence;
			continue;
		}
		if (fence) continue;
		const line = raw.replace(/`[^`]*`/g, "");
		for (const m of line.matchAll(AT_IMPORT)) {
			const tok = m[2].replace(/[.,;:!?)\]}"']+$/, "").replace(/\\ /g, " ");
			if (!tok) continue;
			const p = tok.startsWith("~/") ? path.join(os.homedir(), tok.slice(2)) : path.resolve(path.dirname(file), tok);
			out.push(p);
		}
	}
	return out;
}

const DOC_DIRS = new Set(["docs", "doc", "reference", "references", "knowledge", "kb"]);
/** Whether an imported file is a reference doc that may go behind search (not a rule). Exported for tests. */
export function isReferenceDoc(p: string, text: string): boolean {
	const fm = frontMatter(text);
	const mode = (fm["smart-picker"] || fm.picker || "").toLowerCase();
	if (mode === "always" || /^(true|yes)$/i.test(fm.always || "")) return false;
	const base = path.basename(p).toLowerCase();
	if (base === "claude.md" || base === "agents.md" || base === "main.md") return false;
	const segs = path.dirname(p).split(path.sep).map(s => s.toLowerCase());
	if (segs.includes("rules")) return false;
	if (mode === "search") return true;
	return segs.some(s => DOC_DIRS.has(s));
}

/** Context files named in the prompt (<file path="...">) and, recursively, the reference docs they import. */
function importedDocs(blocks: string[]): { path: string; body: string; set: string }[] {
	const roots = new Set<string>();
	for (const b of blocks) for (const m of b.matchAll(/<file path="([^"]+)">/g)) roots.add(m[1]);
	const out: { path: string; body: string; set: string }[] = [];
	const seen = new Set<string>();
	const walk = (file: string, depth: number) => {
		if (depth > 5 || seen.has(file)) return;
		seen.add(file);
		const text = readText(file);
		if (!text) return;
		const kids = importsOf(file, text);
		if (depth > 0 && !kids.length && isReferenceDoc(file, text)) {
			// the set: the folder above the docs folder (a brain's root), named after it
			const segs = path.dirname(file).split(path.sep);
			let k = segs.length - 1;
			while (k > 0 && !DOC_DIRS.has(segs[k].toLowerCase())) k--;
			const root = k > 0 ? segs.slice(0, k).join(path.sep) : path.dirname(file);
			out.push({ path: file, body: text, set: path.basename(root) || root });
		}
		for (const k of kids) walk(k, depth + 1);
	};
	for (const r of roots) walk(r, 0);
	return out;
}

/** Markdown files in a plugin's docs/ or references/ folders (and its skills' references/), never in the prompt. */
function pluginDocs(roots: string[]): { path: string; body: string; set: string }[] {
	const out: { path: string; body: string; set: string }[] = [];
	const visit = (dir: string, set: string, depth: number) => {
		if (depth > 4 || out.length > 300) return;
		let ents: fs.Dirent[] = [];
		try {
			ents = fs.readdirSync(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const e of ents) {
			const p = path.join(dir, e.name);
			if (e.isDirectory()) visit(p, set, depth + 1);
			else if (/\.(md|markdown|txt)$/i.test(e.name)) {
				const body = readText(p);
				if (body) out.push({ path: p, body, set });
			}
		}
	};
	for (const r of roots) {
		const set = path.basename(r).replace(/___/g, " ").split(" ").filter(Boolean).slice(-2, -1)[0] || path.basename(r);
		for (const d of ["docs", "doc", "reference", "references"]) visit(path.join(r, d), set, 0);
		try {
			for (const s of fs.readdirSync(path.join(r, "skills")))
				for (const d of ["references", "reference", "docs"]) visit(path.join(r, "skills", s, d), set, 0);
		} catch {
			/* no skills folder */
		}
	}
	return out;
}

/** A doc split into passages (by heading, then by blank line), each ranked on its own. */
function docItems(d: { path: string; body: string; set: string }): Item[] {
	const body = stripFrontMatter(d.body);
	const title = docTitle(d.path, d.body);
	const parts: string[] = [];
	for (const sec of body.split(/\n(?=#{1,6}\s)/)) {
		if (sec.length <= 1200) parts.push(sec);
		else for (const para of sec.split(/\n\s*\n/)) if (para.trim()) parts.push(para);
	}
	return parts
		.filter(p => p.trim())
		.map(p => ({
			kind: "doc" as const,
			group: d.set,
			name: d.path,
			title,
			weightText: `${title} ${path.basename(d.path, path.extname(d.path)).replace(/[-_]/g, " ")}`,
			text: p,
			doc: { path: d.path, body },
		}));
}

function skillGroup(s: Json): string {
	const src = s?._source ?? {};
	if (src.pluginName) return String(src.pluginName);
	const dir = path.dirname(String(s.baseDir || path.dirname(String(s.filePath || ""))));
	return dir.startsWith(os.homedir()) ? "~" + dir.slice(os.homedir().length) : dir;
}

// --- prompt rewriting (pure; exported for tests) -------------------------------------------------------------------
const ROUTE_LINE = /^- .*?→ `([^`]+)`/;
const CATALOG_LINE = /^- `([^`]+)` — /;
const OMITTED_LINE = /^Additional mounted MCP tools omitted/;

/** MCP commands the prompt lists one by one (route lines and catalog lines). */
export function listedCommands(blocks: string[]): Set<string> {
	const out = new Set<string>();
	for (const b of blocks)
		for (const line of b.split("\n")) {
			const m = ROUTE_LINE.exec(line) || CATALOG_LINE.exec(line);
			if (m) out.add(m[1]);
		}
	return out;
}

export function groupLineTools(g: Group): string {
	const sum = summarize(g.items.map(i => i.title), [g.name]);
	return `- ${g.name}: ${g.items.length} tools${sum ? ` (${sum})` : ""}`;
}
export function groupLineSkills(g: Group): string {
	const names = g.items.map(i => i.name);
	const shown = names.slice(0, 12).join(", ") + (names.length > 12 ? `, and ${names.length - 12} more` : "");
	return `- [skill set] ${g.name}: ${names.length} skills (${shown})`;
}
export function groupLineDocs(g: Group): string {
	const titles = [...new Set(g.items.map(i => i.title))];
	const shown = titles.slice(0, 10).join("; ") + (titles.length > 10 ? `; and ${titles.length - 10} more` : "");
	return `${g.name}: ${titles.length} reference docs (${shown})`;
}

/** The prompt with hidden MCP tools' lines replaced by one line per group. */
export function rewriteTools(blocks: string[], groups: Group[], omittedAllGrouped: boolean): string[] {
	const hidden = new Set(groups.flatMap(g => g.items.map(i => i.name)));
	if (!hidden.size) return blocks;
	const lines = [
		`The tools of these MCP servers are not listed one by one. Find the command you need with \`${TOOL}\` ` +
			`(kind "tool", a few words of the task); it returns each match's command and usage. Then run it with bash: \`<command> -j '<json>'\`.`,
		...groups.map(groupLineTools),
	];
	let placed = false;
	const out = blocks.map(b => {
		const src = b.split("\n");
		const res: string[] = [];
		for (let i = 0; i < src.length; i++) {
			const line = src[i];
			const m = ROUTE_LINE.exec(line) || CATALOG_LINE.exec(line);
			if (m && hidden.has(m[1])) continue;
			if (omittedAllGrouped && OMITTED_LINE.test(line)) continue;
			res.push(line);
			if (!placed && line.startsWith("## MCP Tool Commands")) {
				// after the section's intro line, when there is one
				if (src[i + 1] === "" && src[i + 2] && !src[i + 2].startsWith("- ")) {
					res.push(src[i + 1], src[i + 2]);
					i += 2;
				}
				res.push(...lines);
				placed = true;
			}
		}
		return res.join("\n");
	});
	if (!placed) out[out.length - 1] = `${out[out.length - 1].trimEnd()}\n\n## MCP Tool Commands\n\n${lines.join("\n")}\n`;
	return out;
}

/** The prompt with hidden skills' `- name: description` lines replaced by one line per skill set. */
export function rewriteSkills(blocks: string[], groups: Group[]): string[] {
	const hidden = new Set(groups.flatMap(g => g.items.map(i => i.name)));
	if (!hidden.size) return blocks;
	const head = `Skill sets below are not listed skill by skill: find the matching skill with \`${TOOL}\` (kind "skill"); it returns the skill's instructions and its skill:// path.`;
	return blocks.map(b => {
		const start = b.indexOf("<skills>");
		const end = b.indexOf("</skills>", start);
		if (start < 0 || end < 0) return b;
		const inner = b.slice(start + "<skills>".length, end).split("\n");
		const kept = inner.filter(l => {
			const m = /^- ([^:\s]+): /.exec(l);
			return !(m && hidden.has(m[1]));
		});
		const body = [kept[0] ?? "", head, ...groups.map(groupLineSkills), ...kept.slice(1)].filter((l, i) => i === 0 || l !== "").join("\n");
		return `${b.slice(0, start)}<skills>${body}\n</skills>${b.slice(end + "</skills>".length)}`;
	});
}

/** Positions in `hay` of `needle` compared without any whitespace (omp's prompt formatting changes spacing). */
export function looseFind(hay: string, needle: string): [number, number] | undefined {
	const sq: string[] = [];
	const map: number[] = [];
	for (let i = 0; i < hay.length; i++)
		if (!/\s/.test(hay[i])) {
			sq.push(hay[i]);
			map.push(i);
		}
	const n = needle.replace(/\s+/g, "");
	if (n.length < 40) return undefined; // too short to be sure it is the doc
	const at = sq.join("").indexOf(n);
	if (at < 0) return undefined;
	return [map[at], map[at + n.length - 1] + 1];
}

/** The prompt with hidden docs' text replaced by one note per doc set. Docs not found in the prompt stay as they are
 * (and are not counted as hidden). Returns the blocks and the paths really taken out. */
export function rewriteDocs(blocks: string[], groups: Group[]): { blocks: string[]; removed: Set<string> } {
	const removed = new Set<string>();
	const out = blocks.slice();
	for (const g of groups) {
		const docs = new Map<string, string>();
		for (const it of g.items) if (it.doc) docs.set(it.name, readText(it.name) || it.doc.body);
		let noteAt: [number, number] | undefined;
		for (const [p, raw] of docs) {
			for (let bi = 0; bi < out.length; bi++) {
				const hit = looseFind(out[bi], raw.trim());
				if (!hit) continue;
				const [s, e] = hit;
				const note =
					noteAt === undefined
						? `[Reference docs of ${groupLineDocs(g)} are not inlined: find a value with \`${TOOL}\` (kind "doc"), or read the file.]`
						: "";
				out[bi] = out[bi].slice(0, s) + note + out[bi].slice(e);
				if (noteAt === undefined) noteAt = [bi, s];
				removed.add(p);
				break;
			}
		}
	}
	return { blocks: out.map(b => b.replace(/\n{3,}/g, "\n\n")), removed };
}

/** A line of MCP server instructions that reads as a rule or a warning: it always stays in the prompt. */
const RULE_LINE = /\b(never|must|do not|don't|dont|always|only|required|forbidden|not allowed|prohibited|warning|important|caution|careful|confirm|approval|before (you|running|any)|destructive|irreversible)\b|!{1}\s*$|[֐-׿]/i;

type InstrDoc = { path: string; body: string; set: string };
/** Server sections ("### <server>" lines, `servers` = the MCP server names, so a "### " line inside a server's own
 * text is not taken for the next server) of a text: each one over `max` characters keeps its first paragraph (cut at
 * ~300 characters) and the lines that read as a rule or warning (RULE_LINE; Hebrew lines too, which the rule words
 * cannot judge) up to `max` characters; the rest goes behind search (kind "doc", the server as group). Exported for
 * tests. */
export function shortenServerSections(text: string, servers: Set<string>, max: number): { text: string; docs: InstrDoc[] } {
	const docs: InstrDoc[] = [];
	const lines = text.split("\n");
	const outLines: string[] = [];
	let i = 0;
	while (i < lines.length) {
		const h = /^### (.+)$/.exec(lines[i]);
		if (!h || !servers.has(h[1].trim())) {
			outLines.push(lines[i++]);
			continue;
		}
		const server = h[1].trim();
		let j = i + 1;
		while (j < lines.length && !(/^### (.+)$/.test(lines[j]) && servers.has(lines[j].slice(4).trim()))) j++;
		const body = lines.slice(i + 1, j).join("\n");
		outLines.push(lines[i]);
		if (body.trim().length <= max || body.includes(`\`${TOOL}\` {"query"`)) {
			outLines.push(...lines.slice(i + 1, j));
		} else {
			const paras = body.trim().split(/\n\s*\n/);
			let first = paras[0].trim();
			if (first.length > 300) {
				const cut = first.slice(0, 300);
				const dot = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"));
				first = (dot > 120 ? cut.slice(0, dot + 1) : cut) + " …";
			}
			const firstSet = new Set(paras[0].split("\n").map(l => l.trim()));
			const rules: string[] = [];
			let used = 0;
			let more = false;
			for (const l of body.split("\n")) {
				if (!l.trim() || firstSet.has(l.trim()) || !RULE_LINE.test(l) || /^\[truncated\]$/.test(l.trim())) continue;
				if (used + l.length > max) {
					more = true;
					continue;
				}
				rules.push(l);
				used += l.length + 1;
			}
			outLines.push(
				first,
				...rules,
				`[${more ? "More rules and details" : "More"} of ${server}'s instructions: \`${TOOL}\` {"query": "<what you need>", "group": "${server}"}]`,
				"",
			);
			docs.push({ path: `mcp-instructions:${server}`, body, set: server });
		}
		i = j;
	}
	return { text: outLines.join("\n"), docs };
}

/** "## MCP Server Instructions" of the system prompt, shortened per server (shortenServerSections). Exported for
 * tests. */
export function rewriteInstructions(blocks: string[], servers: Set<string>, max: number): { blocks: string[]; docs: InstrDoc[] } {
	const docs: InstrDoc[] = [];
	const out = blocks.map(b => {
		const at = b.indexOf("## MCP Server Instructions");
		if (at < 0) return b;
		const nextH2 = b.slice(at + 2).search(/\n## (?!#)/);
		const end = nextH2 < 0 ? b.length : at + 2 + nextH2;
		const r = shortenServerSections(b.slice(at, end), servers, max);
		docs.push(...r.docs);
		return b.slice(0, at) + r.text + b.slice(end);
	});
	return { blocks: out, docs };
}

/** omp's "Tool command inventory changed" notice without the lines of commands that the rewritten prompt lists or
 * that are behind search (omp adds the notice when an extension changed the prompt's first block, and would list every
 * MCP command again). "" when nothing is left to announce. Exported for tests. */
export function filterMountNotice(text: string, drop: Set<string>): string {
	const lines = text.split("\n").filter(l => {
		const m = CATALOG_LINE.exec(l);
		return !(m && drop.has(m[1]));
	});
	const hasAdded = lines.some(l => CATALOG_LINE.test(l));
	const out = hasAdded
		? lines
		: lines.filter(l => !/^Available tools\./.test(l) && !/^Run `<tool-name> --help` before first use\./.test(l));
	const body = out.filter(l => !/^<\/?system-notice>$/.test(l) && !/^Tool command inventory changed\.$/.test(l) && l.trim());
	return body.length ? out.join("\n") : "";
}

// --- ranking ------------------------------------------------------------------------------------------------------
export interface Ranked {
	item: Item;
	score: number;
}
export class Index {
	items: Item[];
	groups: Group[];
	bm: Bm25;
	constructor(items: Item[], groups: Group[]) {
		this.items = items;
		this.groups = groups;
		this.bm = new Bm25(items.map(i => [...tokenize(i.weightText), ...tokenize(i.weightText), ...tokenize(i.text)]));
	}
	/** Items ranked for a query by BM25 (and by vectors when given: reciprocal rank fusion). Items of a group the
	 * query names (an MCP server, a plugin, a doc set: "using the grafana tools") rank first. */
	rank(query: string, kind?: string, group?: string, vectors?: { q: number[]; v: (number[] | undefined)[] }): Ranked[] {
		const qt = tokenize(query);
		const qs = new Set(qt);
		const bm = this.bm.scores(qt);
		const ok = (i: number) =>
			(!kind || kind === "any" || this.items[i].kind === kind) &&
			(!group || this.items[i].group.toLowerCase() === group.toLowerCase() || this.items[i].group.toLowerCase().endsWith(`:${group.toLowerCase()}`));
		const named = new Map<string, boolean>();
		// fused scores are close together (1/(60+rank)), so there the boost only reorders near ties
		const factor = vectors ? 1.1 : 1.5;
		const boost = (i: number) => {
			const g = this.items[i].group;
			if (!named.has(g)) named.set(g, tokenize(g.replace(/[:/_.-]+/g, " ")).some(t => t.length > 2 && qs.has(t)));
			return named.get(g) ? factor : 1;
		};
		const idx = this.items.map((_, i) => i).filter(ok);
		const byBm = idx.filter(i => bm[i] > 0).sort((a, b) => bm[b] - bm[a]);
		let score = new Map<number, number>(byBm.map(i => [i, bm[i]]));
		if (vectors) {
			const cos = idx.map(i => [i, cosine(vectors.q, vectors.v[i])] as [number, number]).filter(([, c]) => c > 0);
			cos.sort((a, b) => b[1] - a[1]);
			const rrf = new Map<number, number>();
			byBm.forEach((i, r) => rrf.set(i, (rrf.get(i) ?? 0) + 1 / (60 + r)));
			cos.forEach(([i], r) => rrf.set(i, (rrf.get(i) ?? 0) + 1 / (60 + r)));
			score = rrf;
		}
		return [...score.entries()]
			.map(([i, sc]) => [i, sc * boost(i)] as [number, number])
			.sort((a, b) => b[1] - a[1])
			.map(([i, sc]) => ({ item: this.items[i], score: sc }));
	}
}
function cosine(a: number[] | undefined, b: number[] | undefined): number {
	if (!a || !b || a.length !== b.length) return 0;
	let d = 0;
	let na = 0;
	let nb = 0;
	for (let i = 0; i < a.length; i++) {
		d += a[i] * b[i];
		na += a[i] * a[i];
		nb += b[i] * b[i];
	}
	return na && nb ? d / Math.sqrt(na * nb) : 0;
}

// --- MCP command lookups ------------------------------------------------------------------------------------------
const LOOKUP = /^\s*(?:which|whereis|type|hash|command\s+-[vV])\s+(?:-\S+\s+)*(mcp__[A-Za-z0-9_]+)\s*(?:2>\S+\s*)?$/;
const FIND_MCP = /^\s*(?:find|locate|ls)\b[^|;&]*\bmcp__|\|\s*grep\b[^|;&]*\bmcp__/;
/** The answer to a bash call that looks for an MCP tool command on disk (which / type / command -v / find ... mcp__),
 * or null for any other command. omp mounts MCP tools as commands of its own bash tool, not as files, so such a lookup
 * always fails; the answer says how to run the tool instead. Exported for tests. */
export function mcpLookupAnswer(command: string, tools: Json[]): string | null {
	const cmd = String(command ?? "");
	const m = LOOKUP.exec(cmd);
	if (!m && !FIND_MCP.test(cmd)) return null;
	const head = "MCP tool commands are not files: `which`, `type`, `find` and `ls` cannot see them. They run only as commands of this bash tool, by name.";
	if (m) {
		const t = tools.find(x => x?.name === m[1] && x?.mcpServerName);
		if (t) return `${head}\n\`${t.name}\` is the MCP tool ${t.mcpToolName ?? t.name} of server ${t.mcpServerName}. Run it directly:\n${toolUsage(t)}`;
		return `${head}\nThere is no MCP tool command \`${m[1]}\`. Find the right one with \`${TOOL}\` (kind "tool", a few words of the task).`;
	}
	return `${head}\nFind the one you need with \`${TOOL}\` (kind "tool", a few words of the task); it returns the exact command and its arguments.`;
}

/** The answer of the search tool: the best matches, one per command / skill / doc, with their usage. */
export function renderResults(ranked: Ranked[], top: number, skillBodyBytes: number, query: string): string {
	const seen = new Set<string>();
	const picked: Ranked[] = [];
	const bestPassages = new Map<string, string[]>();
	for (const r of ranked) {
		const key = `${r.item.kind}:${r.item.name}`;
		if (r.item.kind === "doc") {
			const ps = bestPassages.get(key) ?? [];
			if (ps.length < 2) ps.push(r.item.text.trim());
			bestPassages.set(key, ps);
		}
		if (seen.has(key)) continue;
		seen.add(key);
		if (picked.length < top) picked.push(r);
	}
	if (!picked.length) return `No match for "${query}". Try other words, or kind "any".`;
	const out: string[] = [];
	let firstSkill = true;
	picked.forEach((r, n) => {
		const it = r.item;
		if (it.kind === "tool") {
			out.push(`${n + 1}. MCP tool \`${it.name}\` (server ${it.group}; run it with bash)`, `   ${String(it.tool?.description ?? "").slice(0, 600)}`, toolUsage(it.tool).replace(/^/gm, "   "));
		} else if (it.kind === "skill") {
			const s = it.skill;
			out.push(`${n + 1}. skill ${it.name} (${it.group}): ${s?.description ?? ""}`, `   read skill://${it.name} (file ${s?.filePath ?? "?"})`);
			if (firstSkill) {
				const body = stripFrontMatter(readText(String(s?.filePath ?? ""))).trim();
				if (body) {
					const cut = Buffer.byteLength(body) > skillBodyBytes ? `${body.slice(0, skillBodyBytes)}\n[… cut; read skill://${it.name} for the rest]` : body;
					out.push(`   --- skill ${it.name} instructions ---`, cut.replace(/^/gm, "   "), "   --- end ---");
				}
				firstSkill = false;
			}
		} else {
			const ps = bestPassages.get(`doc:${it.name}`) ?? [it.text];
			out.push(`${n + 1}. doc "${it.title}" (${it.group}): ${it.name}`, ...ps.map(p => p.slice(0, 1200).replace(/^/gm, "   > ")));
		}
	});
	return out.join("\n");
}

// --- embeddings (optional) ---------------------------------------------------------------------------------------
interface Embedder {
	model: string;
	embed(texts: string[]): Promise<number[][]>;
}
async function getJson(url: string, key: string | undefined, ms: number, body?: unknown): Promise<Json> {
	const ac = new AbortController();
	const t = setTimeout(() => ac.abort(), ms);
	try {
		const r = await fetch(url, {
			method: body === undefined ? "GET" : "POST",
			headers: { "content-type": "application/json", ...(key && key !== "<no-auth>" ? { authorization: `Bearer ${key}` } : {}) },
			body: body === undefined ? undefined : JSON.stringify(body),
			signal: ac.signal,
		});
		if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
		return await r.json();
	} finally {
		clearTimeout(t);
	}
}
/** The embedding model of the session model's LiteLLM, or undefined (then BM25 alone). */
async function detectEmbedder(ctx: Json, s: Settings): Promise<Embedder | undefined> {
	if (/^(off|no|false|0)$/i.test(s.embeddings)) return undefined;
	const model = ctx?.model;
	const base = String(model?.baseUrl ?? "").replace(/\/+$/, "");
	if (!/^https?:\/\//.test(base)) return undefined;
	const explicit = s.embeddings && !/^auto$/i.test(s.embeddings) ? s.embeddings : "";
	// only the team's own gateway: the provider paas installs (litellm), or a model the admin named
	if (!explicit && model?.provider !== "litellm") return undefined;
	let key: string | undefined;
	try {
		key = await ctx.modelRegistry?.getApiKey?.(model);
		if (typeof key !== "string") key = undefined;
	} catch {
		key = undefined;
	}
	let id = explicit;
	if (!id) {
		const root = base.replace(/\/v1$/, "");
		try {
			const info = await getJson(`${root}/model/info`, key, 3000);
			const m = (info?.data ?? []).find((x: Json) => x?.model_info?.mode === "embedding");
			if (m?.model_name) id = String(m.model_name);
		} catch {
			/* not LiteLLM, or no /model/info */
		}
		if (!id) {
			const list = await getJson(`${base}/models`, key, 3000).catch(() => undefined);
			const m = (list?.data ?? []).find((x: Json) => /embed/i.test(String(x?.id ?? "")));
			if (m?.id) id = String(m.id);
		}
	}
	if (!id) return undefined;
	return {
		model: id,
		async embed(texts: string[]) {
			const out: number[][] = [];
			for (let i = 0; i < texts.length; i += 64) {
				const r = await getJson(`${base}/embeddings`, key, 20000, { model: id, input: texts.slice(i, i + 64) });
				const data = [...(r?.data ?? [])].sort((a: Json, b: Json) => (a.index ?? 0) - (b.index ?? 0));
				if (data.length !== Math.min(64, texts.length - i)) throw new Error("embeddings: wrong number of vectors");
				for (const d of data) out.push(d.embedding);
			}
			return out;
		},
	};
}
function cacheFile(model: string): string {
	return path.join(agentDir(), "cache", "paas-smart-picker", `${model.replace(/[^A-Za-z0-9._-]+/g, "_")}.json`);
}
const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex").slice(0, 32);
async function vectorsFor(e: Embedder, texts: string[]): Promise<number[][]> {
	const f = cacheFile(e.model);
	let cache: Record<string, number[]> = {};
	try {
		cache = JSON.parse(fs.readFileSync(f, "utf8"));
	} catch {
		cache = {};
	}
	const hashes = texts.map(sha);
	const missing = [...new Set(hashes.map((h, i) => (cache[h] ? -1 : i)).filter(i => i >= 0))];
	if (missing.length) {
		const vs = await e.embed(missing.map(i => texts[i]));
		missing.forEach((i, k) => (cache[hashes[i]] = vs[k].map(x => Math.round(x * 1e5) / 1e5)));
		try {
			fs.mkdirSync(path.dirname(f), { recursive: true });
			fs.writeFileSync(`${f}.tmp`, JSON.stringify(cache));
			fs.renameSync(`${f}.tmp`, f);
		} catch {
			/* in memory only */
		}
	}
	return hashes.map(h => cache[h]);
}

// --- building it from a session --------------------------------------------------------------------------------------
export interface Built {
	index: Index;
	blocks: string[];
	changed: boolean;
	note: string;
	/** commands the rewritten prompt lists or that are behind search: no notice line needed for them */
	known: Set<string>;
}
/** Build the index and the rewritten prompt. Never throws for missing parts; the caller catches the rest. */
export function build(blocks: string[], tools: Json[], activeTools: string[], skills: Json[], s: Settings): Built {
	const items: Item[] = [];
	const groups: Group[] = [];
	let out = blocks.slice();
	const active = new Set(activeTools);
	const canSearch = active.has(TOOL);
	// tools: MCP tools mounted as commands (listed in the prompt, or omitted by omp's bound)
	const listed = listedCommands(blocks);
	const mcp = tools.filter(t => t?.mcpServerName && typeof t.name === "string");
	// omp bounds its list and says so; the tools it left out are mounted too (run as commands)
	const omittedLine = blocks.some(b => b.split("\n").some(l => OMITTED_LINE.test(l)));
	const byServer = new Map<string, Json[]>();
	for (const t of mcp) {
		const k = String(t.mcpServerName);
		if (!byServer.has(k)) byServer.set(k, []);
		byServer.get(k)!.push(t);
	}
	const toolGroups: Group[] = [];
	for (const [server, ts] of [...byServer.entries()].sort()) {
		const its = ts.map(toolItem);
		items.push(...its);
		// mounted as commands (tools.commands): listed as command lines, or some listed and the rest omitted by omp
		const allMounted = ts.every(t => listed.has(t.name)) || (omittedLine && ts.some(t => listed.has(t.name)));
		// a server omp left partly out of its bounded list is grouped whatever its size: a group line beats "omitted"
		const partlyOmitted = omittedLine && ts.some(t => !listed.has(t.name));
		const g: Group = {
			kind: "tool",
			name: server,
			items: its,
			hidden: s.tools && canSearch && allMounted && active.has("bash") && (ts.length >= s.minGroup || partlyOmitted),
		};
		groups.push(g);
		if (g.hidden) toolGroups.push(g);
	}
	const unlisted = mcp.filter(t => !listed.has(t.name));
	const omittedAllGrouped = unlisted.every(t => toolGroups.some(g => g.name === t.mcpServerName));
	out = rewriteTools(out, toolGroups, omittedAllGrouped);
	// long MCP server instructions: rules and the first paragraph stay, the rest behind search
	if (s.instructions !== false && canSearch) {
		const ri = rewriteInstructions(out, new Set(byServer.keys()), s.instructionsMax ?? 800);
		out = ri.blocks;
		for (const d of ri.docs) {
			const its = docItems(d).map(it => ({ ...it, title: `${d.set} server instructions` }));
			items.push(...its);
			groups.push({ kind: "doc", name: `${d.set} instructions`, items: its, hidden: true });
		}
	}
	// skills
	const listedSkills = new Set<string>();
	for (const b of blocks) {
		const st = b.indexOf("<skills>");
		const en = b.indexOf("</skills>", st);
		if (st >= 0 && en > st) for (const m of b.slice(st, en).matchAll(/^- ([^:\s]+): /gm)) listedSkills.add(m[1]);
	}
	const bySet = new Map<string, Json[]>();
	for (const sk of skills) {
		if (!sk?.name) continue;
		const k = skillGroup(sk);
		if (!bySet.has(k)) bySet.set(k, []);
		bySet.get(k)!.push(sk);
	}
	const skillGroups: Group[] = [];
	for (const [set, sks] of [...bySet.entries()].sort()) {
		const its: Item[] = sks.map(sk => ({
			kind: "skill",
			group: set,
			name: sk.name,
			title: sk.name,
			weightText: `${sk.name.replace(/[-_]/g, " ")} ${sk.description ?? ""}`,
			text: `${set} ${stripFrontMatter(readText(String(sk.filePath ?? ""))).slice(0, 3000)}`,
			skill: sk,
		}));
		items.push(...its);
		const shown = sks.filter(sk => listedSkills.has(sk.name));
		const g: Group = { kind: "skill", name: set, items: its.filter(i => listedSkills.has(i.name)), hidden: false };
		g.hidden = s.skills && canSearch && shown.length >= s.minGroup;
		groups.push(g);
		if (g.hidden) skillGroups.push(g);
	}
	out = rewriteSkills(out, skillGroups);
	// docs: imported reference docs (taken out of the prompt) and plugin docs (searchable only)
	const docSets = new Map<string, { path: string; body: string; set: string }[]>();
	const imported = s.docs ? importedDocs(blocks) : [];
	for (const d of imported) {
		if (!docSets.has(d.set)) docSets.set(d.set, []);
		docSets.get(d.set)!.push(d);
	}
	const docGroups: Group[] = [];
	for (const [set, ds] of [...docSets.entries()].sort()) {
		const its = ds.flatMap(docItems);
		items.push(...its);
		const bytes = ds.reduce((a, d) => a + d.body.length, 0);
		const g: Group = { kind: "doc", name: set, items: its, hidden: s.docs && canSearch && (ds.length >= s.minGroup || bytes >= 3000) };
		groups.push(g);
		if (g.hidden) docGroups.push(g);
	}
	const r = rewriteDocs(out, docGroups);
	out = r.blocks;
	const roots = [...new Set(skills.map(sk => sk?._source?.pluginRoot ?? sk?.pluginRoot).filter(Boolean).map(String))];
	const extra = pluginDocs(roots).filter(d => !imported.some(i => i.path === d.path));
	for (const d of extra) {
		const its = docItems(d);
		items.push(...its);
		const g = groups.find(x => x.kind === "doc" && x.name === d.set);
		if (g) g.items.push(...its);
		else groups.push({ kind: "doc", name: d.set, items: its, hidden: false });
	}
	for (const g of docGroups) if (!g.items.some(i => r.removed.has(i.name))) g.hidden = false;
	const hidden = groups.filter(g => g.hidden);
	const changed = out.some((b, i) => b !== blocks[i]);
	const note = hidden.length
		? `behind search: ${hidden.map(g => `${g.name} (${new Set(g.items.map(i => i.name)).size} ${g.kind}s)`).join(", ")}`
		: "nothing grouped (every group is small, or search is unavailable)";
	const known = new Set([...listedCommands(out), ...toolGroups.flatMap(g => g.items.map(i => i.name))]);
	return { index: new Index(items, groups), blocks: out, changed, note, known };
}

// --- the extension ------------------------------------------------------------------------------------------------
export default function paasSmartPicker(pi: Json): void {
	let s = settings();
	let built: Built | undefined;
	let builtTools = ""; // the tool names `built` was made with
	let searchIndex: Index | undefined;
	let sig = "";
	let lastError = "";
	let mode = "bm25";
	const noticeDocs = new Map<string, InstrDoc>(); // instructions shortened in omp's notices, found by search too
	let embedder: Embedder | undefined | null; // null: not detected yet
	let vecs: { items: Item[]; v: (number[] | undefined)[] } | undefined;

	pi.registerCommand("paas-picker", {
		description: "paas-smart-picker: state, groups behind search, ranking (see docs/OMP.md Extensions)",
		handler: async (_args: string, ctx: Json) => {
			s = settings();
			const msg = !s.on
				? "paas-smart-picker is off (smart-picker = on in ~/.omp/agent/paas-extensions.conf turns it on again)"
				: `paas-smart-picker is on: ${built ? built.note : "no prompt seen yet"}; ranking ${mode}${lastError ? `; last error: ${lastError}` : ""}`;
			ctx?.ui?.notify ? ctx.ui.notify(msg, "info") : console.log(msg);
		},
	});
	if (!s.on) return;

	const z = pi.zod;
	pi.registerTool({
		name: TOOL,
		label: "Catalog search",
		description:
			"Find MCP tools, skills and reference docs that are not listed one by one in the prompt (the grouped lines). " +
			"Give a few words of what you need; returns the best matches: a tool's bash command with its usage and arguments, " +
			"a skill's instructions and skill:// path, a doc's best passage and path.",
		parameters: z.object({
			query: z.string().describe("what you need, in a few words (e.g. 'firing alert rules', 'release notes format')"),
			kind: z.enum(["tool", "skill", "doc", "any"]).optional().describe("tool | skill | doc | any (default any)"),
			group: z.string().optional().describe("only this MCP server / skill set / doc set"),
		}),
		approval: "read",
		loadMode: "essential",
		async execute(_id: string, params: Json, _signal: unknown, _u: unknown, ctx: Json) {
			try {
				// the index of the last prompt; built again from the live prompt when there was none (a resumed session)
				// or MCP servers connected since (omp connects some after the first prompt)
				const all = pi.getAllTools();
				const key = all.map((t: Json) => t.name).join(",");
				if (!built || key !== builtTools) {
					const sys = ctx?.getSystemPrompt?.() ?? built?.blocks ?? [];
					searchIndex = build(sys, all, pi.getActiveTools(), [...(ctx?.skills ?? [])], s).index;
				} else searchIndex = built.index;
				let idx = searchIndex;
				if (noticeDocs.size) {
					const extra = [...noticeDocs.values()].flatMap(d => docItems(d).map(it => ({ ...it, title: `${d.set} server instructions` })));
					idx = new Index([...idx.items.filter(it => !noticeDocs.has(it.group) || it.kind !== "doc" || !it.name.startsWith("mcp-instructions:")), ...extra], idx.groups);
				}
				let vectors: { q: number[]; v: (number[] | undefined)[] } | undefined;
				try {
					if (embedder === null) embedder = await detectEmbedder(ctx, s); // once per session
					if (embedder) {
						if (!vecs || vecs.items !== idx.items) vecs = { items: idx.items, v: await vectorsFor(embedder, idx.items.map(i => `${i.weightText}\n${i.text}`.slice(0, 2000))) };
						const [q] = await embedder.embed([String(params.query)]);
						vectors = { q, v: vecs.v };
						mode = `embeddings (${embedder.model}) + bm25`;
					}
				} catch (e) {
					lastError = `embeddings: ${e instanceof Error ? e.message : e}`;
					embedder = undefined;
					mode = "bm25 (embeddings failed)";
				}
				const ranked = idx.rank(String(params.query ?? ""), params.kind, params.group, vectors);
				return { content: [{ type: "text", text: renderResults(ranked, s.top, s.skillBodyBytes, String(params.query ?? "")) }], details: { mode } };
			} catch (e) {
				lastError = String(e instanceof Error ? e.message : e);
				return { content: [{ type: "text", text: `catalog search failed: ${lastError}` }], details: {}, isError: true };
			}
		},
	});
	embedder = null;

	// a lookup of an MCP tool command on disk can only fail: answer it with the tool's usage (no prompt change)
	if (s.lookupHint) {
		pi.on("tool_call", async (e: Json) => {
			try {
				if (String(e?.toolName) !== "bash") return undefined;
				const answer = mcpLookupAnswer(String(e?.input?.command ?? ""), pi.getAllTools());
				return answer ? { block: true, reason: answer } : undefined;
			} catch {
				return undefined;
			}
		});
	}

	pi.on("before_agent_start", async (event: Json, ctx: Json) => {
		try {
			const blocks: string[] = Array.isArray(event?.systemPrompt) ? event.systemPrompt : [];
			if (!blocks.length) return;
			const tools = pi.getAllTools();
			const active = pi.getActiveTools();
			const skills = [...(ctx?.skills ?? [])];
			const key = sha(JSON.stringify([blocks, tools.map((t: Json) => t.name), active, skills.map((k: Json) => k.name)]));
			if (key !== sig || !built) {
				built = build(blocks, tools, active, skills, s);
				builtTools = tools.map((t: Json) => t.name).join(",");
				sig = key;
			}
			return built.changed ? { systemPrompt: built.blocks } : undefined;
		} catch (e) {
			lastError = String(e instanceof Error ? e.message : e); // fail open: omp's own prompt, every item listed
			built = undefined;
			return undefined;
		}
	});

	// omp announces the mounted commands again in a notice when the prompt's first block was changed; keep only the
	// lines the model does not have yet
	pi.on("context", async (event: Json) => {
		try {
			if (!Array.isArray(event?.messages)) return;
			let changed = false;
			const out: Json[] = [];
			for (const m of event.messages) {
				// instructions of MCP servers that connected after the prompt was built (a web chat's remote servers):
				// omp announces them in full in a notice; shortened like the prompt's section
				if (m?.role === "custom" && m.customType === "mcp-instructions-notice" && s.instructions !== false && pi.getActiveTools().includes(TOOL)) {
					const text = typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((c: Json) => c?.text ?? "").join("") : "";
					const servers = new Set<string>(pi.getAllTools().filter((t: Json) => t?.mcpServerName).map((t: Json) => String(t.mcpServerName)));
					for (const a of m.details?.announced ?? []) if (typeof a?.server === "string") servers.add(a.server);
					const r = shortenServerSections(text, servers, s.instructionsMax ?? 800);
					if (r.docs.length) {
						for (const d of r.docs) noticeDocs.set(d.set, d);
						changed = true;
						out.push({ ...m, content: typeof m.content === "string" ? r.text : [{ type: "text", text: r.text }] });
						continue;
					}
				}
				if (!built?.changed) {
					out.push(m);
					continue;
				}
				if (m?.role === "custom" && m.customType === "tool-command-mount-notice") {
					const text = typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((c: Json) => c?.text ?? "").join("") : "";
					const kept = filterMountNotice(text, built.known);
					if (kept !== text) {
						changed = true;
						if (kept) out.push({ ...m, content: typeof m.content === "string" ? kept : [{ type: "text", text: kept }] });
						continue;
					}
				}
				out.push(m);
			}
			return changed ? { messages: out } : undefined;
		} catch {
			return undefined;
		}
	});
}
