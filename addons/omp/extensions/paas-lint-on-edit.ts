/**
 * paas-lint-on-edit: after omp writes or edits a shell, Python, JSON or YAML file, check that the file still parses
 * and tell the model right away when it does not. ON by default; it only ever adds a short note to a tool result,
 * never removes or shortens anything, and says nothing when the file is fine.
 *
 * The idea comes from pi-lens (MIT, https://github.com/apmantza/pi-lens: LSP, linters and type checks after each
 * edit). omp already runs language servers after writes (lsp.diagnosticsOnWrite) when they are installed; the VM is
 * offline and usually has none, so this covers the files a storage admin edits most with tools that are always there:
 *   .sh .bash .ksh / shebang sh|bash   shellcheck -f gcc (when installed), else bash -n
 *   .py / shebang python               python3: ast.parse (no .pyc written)
 *   .json                              JSON.parse (in process)
 *   .yaml .yml                         Bun's YAML parser (in process; multi-document files too). Skipped when the file
 *                                      holds Jinja/Helm templating ({{ or {%), which is not plain YAML.
 * Each check has 5 s; a check that cannot run says nothing.
 *
 * Switch (one line): `lint-on-edit = off` in /etc/paas/omp/extensions.conf (team) or ~/.omp/agent/paas-extensions.conf
 * (person, wins), or PAAS_OMP_LINT_ON_EDIT=off in the environment (wins). `lint-on-edit.shellcheck = off` keeps
 * shell files to bash -n. /paas-lint shows the state. Dependency-free (node:* and Bun only).
 */
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Json = any;
const NAME = "lint-on-edit";

// --- switches: shared format of paas's omp extensions (key = value lines, # comments) ---------------------------
function confFiles(): string[] {
	const etc = process.env.PAAS_OMP_ETC || "/etc/paas/omp";
	const agent = process.env.OMP_AGENT_DIR || path.join(os.homedir(), ".omp", "agent");
	return [path.join(etc, "extensions.conf"), path.join(agent, "paas-extensions.conf")];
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
function isOn(v: string): boolean {
	return /^(1|on|true|yes|enabled?)$/i.test(v.trim());
}

function which(cmd: string): string | null {
	for (const d of (process.env.PATH || "/usr/bin:/bin").split(":")) {
		const p = path.join(d || ".", cmd);
		try {
			fs.accessSync(p, fs.constants.X_OK);
			return p;
		} catch {
			/* next */
		}
	}
	return null;
}

function run(cmd: string, args: string[], cwd: string): { code: number | null; out: string } {
	const r = spawnSync(cmd, args, { cwd, timeout: 5000, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
	if (r.error) return { code: null, out: "" };
	return { code: r.status, out: `${r.stdout || ""}${r.stderr || ""}`.trim() };
}

function kind(file: string, head: string): "sh" | "py" | "json" | "yaml" | null {
	const ext = path.extname(file).toLowerCase();
	if ([".sh", ".bash", ".ksh"].includes(ext)) return "sh";
	if (ext === ".py") return "py";
	if (ext === ".json") return "json";
	if (ext === ".yaml" || ext === ".yml") return "yaml";
	if (!ext && head.startsWith("#!")) {
		if (/\b(ba|k)?sh\b/.test(head.split("\n")[0])) return "sh";
		if (/python/.test(head.split("\n")[0])) return "py";
	}
	return null;
}

const MAX_NOTE = 3000;

/** Problems found in `file`, as text for the model, or "" when it is fine or cannot be checked. Exported for tests. */
export function check(file: string, cwd: string, useShellcheck = true): string {
	let text: string;
	try {
		const st = fs.statSync(file);
		if (!st.isFile() || st.size > 2_000_000) return "";
		text = fs.readFileSync(file, "utf8");
	} catch {
		return "";
	}
	const k = kind(file, text.slice(0, 200));
	if (!k) return "";
	switch (k) {
		case "sh": {
			const sc = useShellcheck ? which("shellcheck") : null;
			if (sc) {
				// errors and warnings only: style notes would be noise
				const r = run(sc, ["-f", "gcc", "-S", "warning", file], cwd);
				return r.code && r.out ? `shellcheck:\n${r.out}` : "";
			}
			const sh = /^#!.*\bksh\b/.test(text) ? null : which("bash");
			if (!sh) return "";
			const r = run(sh, ["-n", file], cwd);
			return r.code && r.out ? `bash -n (syntax):\n${r.out}` : "";
		}
		case "py": {
			const py = which("python3");
			if (!py) return "";
			const code =
				"import ast,sys\ntry:\n ast.parse(open(sys.argv[1],encoding='utf-8').read(),sys.argv[1])\n" +
				"except SyntaxError as e:\n print(f'{e.filename}:{e.lineno}:{e.offset}: {e.msg}'); print((e.text or '').rstrip()); sys.exit(1)";
			const r = run(py, ["-I", "-c", code, file], cwd);
			return r.code === 1 && r.out ? `python3 (syntax):\n${r.out.split("\n").slice(0, 4).join("\n")}` : "";
		}
		case "json": {
			if (!text.trim()) return "";
			try {
				JSON.parse(text);
				return "";
			} catch (e) {
				return `JSON does not parse: ${(e as Error).message}`;
			}
		}
		case "yaml": {
			if (/\{\{|\{%/.test(text)) return "";
			const Y = (globalThis as Json).Bun?.YAML;
			if (!Y?.parse) return "";
			try {
				Y.parse(text);
				return "";
			} catch (e) {
				return `YAML does not parse: ${(e as Error).message}`;
			}
		}
	}
	return "";
}

function paths(input: Json, cwd: string): string[] {
	const out: string[] = [];
	for (const p of [input?.path, input?.file_path, ...(Array.isArray(input?.paths) ? input.paths : [])]) {
		if (typeof p === "string" && p && !/^[a-z][a-z0-9+.-]*:\/\//i.test(p)) {
			out.push(path.resolve(cwd, p.startsWith("~/") ? path.join(os.homedir(), p.slice(2)) : p));
		}
	}
	return [...new Set(out)];
}

export default function paasLintOnEdit(pi: Json): void {
	const state = () => {
		const c = readConf();
		return { on: isOn(conf(c, NAME, "on")), shellcheck: isOn(conf(c, `${NAME}.shellcheck`, "on")) };
	};
	let s = state();
	let notes = 0;
	pi.registerCommand("paas-lint", {
		description: "paas-lint-on-edit: state (checks shell/Python/JSON/YAML files after omp edits them)",
		handler: async (_args: string, ctx: Json) => {
			s = state();
			const msg = s.on
				? `paas-lint-on-edit is on (shell: ${s.shellcheck && which("shellcheck") ? "shellcheck" : "bash -n"}); ${notes} problem note(s) so far`
				: "paas-lint-on-edit is off";
			ctx?.ui?.notify ? ctx.ui.notify(msg, "info") : console.log(msg);
		},
	});
	if (!s.on) return;

	pi.on("tool_result", async (event: Json, ctx: Json) => {
		if (event.isError || (event.toolName !== "write" && event.toolName !== "edit")) return;
		const cwd = ctx?.cwd || process.cwd();
		const found: string[] = [];
		for (const f of paths(event.input, cwd)) {
			const r = check(f, cwd, s.shellcheck);
			if (r) found.push(`${path.relative(cwd, f) || f}: ${r}`);
		}
		if (!found.length) return;
		notes++;
		let note = `[paas-lint-on-edit] syntax check of the file just written failed (the write itself happened):\n${found.join("\n")}`;
		if (note.length > MAX_NOTE) note = note.slice(0, MAX_NOTE) + "\n... (more; run the check yourself)";
		return { content: [...(Array.isArray(event.content) ? event.content : []), { type: "text", text: note }] };
	});
}
