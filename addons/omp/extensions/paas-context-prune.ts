/**
 * paas-context-prune: keeps long omp sessions lean by hiding the middle of big, old, uneventful tool outputs from
 * the model, with every original one call away (context_tree_query). OFF by default.
 *
 * A native omp port of the idea in pi-context-prune (MIT, (c) 2026 Arnav Gupta,
 * https://github.com/championswimmer/pi-context-prune): prune old tool results from what is sent to the model,
 * never from the session, and give the model a query tool to get any original back. Differences, on purpose:
 *   - no summarizer model: the kept text is the output's own first and last lines, word for word (a summary written
 *     by a model can drop the one line that mattered, and costs a model call on the shared GPU);
 *   - never touched: errors (isError), MCP results (mcp__* tools, and bash running an MCP tool command), anything that
 *     mentions an error, failure, alert, warning, critical, degraded, offline, denied ... (PROTECT below), images, and
 *     the last `keep-turns` user turns;
 *   - batched: results are hidden only once `batch-bytes` of them have piled up, so the prompt prefix that vLLM caches
 *     changes rarely (each prune makes the next request re-read the conversation from the first changed message).
 *
 * Switch (one line): `context-prune = on` in /etc/paas/omp/extensions.conf (team) or ~/.omp/agent/paas-extensions.conf
 * (person, wins), or PAAS_OMP_CONTEXT_PRUNE=on in the environment (wins). Tunables, same places:
 *   context-prune.keep-turns   = 4       the last N user turns stay whole
 *   context-prune.min-bytes    = 8000    only outputs bigger than this
 *   context-prune.batch-bytes  = 60000   hide nothing until this many bytes can be hidden at once
 *   context-prune.head-lines   = 20      lines kept from the start of a hidden output
 *   context-prune.tail-lines   = 20      lines kept from the end
 * /paas-prune shows the state and what was hidden. Off: nothing is registered or changed (no tool, no prompt change).
 * Dependency-free (node:* only).
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Json = any;
const NAME = "context-prune";
const ENTRY = "paas-context-prune";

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
function envKey(key: string): string {
	return "PAAS_OMP_" + key.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
}
function conf(c: Record<string, string>, key: string, def: string): string {
	return process.env[envKey(key)] ?? c[key] ?? def;
}
function isOn(v: string): boolean {
	return /^(1|on|true|yes|enabled?)$/i.test(v.trim());
}
function num(c: Record<string, string>, key: string, def: number): number {
	const n = Number(conf(c, key, String(def)));
	return Number.isFinite(n) && n >= 0 ? n : def;
}

// --- what may never be hidden -----------------------------------------------------------------------------------
// Words that mark output a storage admin needs whole: errors, alerts and states. Matched anywhere in the text.
const PROTECT =
	/\b(err(or|ors)?|fail(ed|ure|ures|ing)?|fatal|crit(ical)?|alert(s|ing)?|alarm|warn(ing|ings)?|exception|traceback|panic|denied|forbidden|unauthori[sz]ed|refused|timed? ?out|timeout|unreachable|degraded|offline|down|faulted|corrupt(ed|ion)?|unhealthy|not ready|crashloop\w*|oomkill\w*|evicted|rebuild(ing)?|resync(ing)?|failover|split.?brain|read.?only|full|exhausted|quota|over.?commit\w*|latency|stale|lost|missing|abort(ed)?|segfault|killed|severity|sev[0-9])\b/i;

function textOf(content: Json): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return content.map((b: Json) => (b && b.type === "text" && typeof b.text === "string" ? b.text : "")).join("\n");
}
function onlyText(content: Json): boolean {
	return Array.isArray(content) && content.every((b: Json) => b && b.type === "text");
}

interface Settings {
	on: boolean;
	keepTurns: number;
	minBytes: number;
	batchBytes: number;
	head: number;
	tail: number;
}
function settings(): Settings {
	const c = readConf();
	return {
		on: isOn(conf(c, NAME, "off")),
		keepTurns: num(c, `${NAME}.keep-turns`, 4),
		minBytes: num(c, `${NAME}.min-bytes`, 8000),
		batchBytes: num(c, `${NAME}.batch-bytes`, 60000),
		head: num(c, `${NAME}.head-lines`, 20),
		tail: num(c, `${NAME}.tail-lines`, 20),
	};
}

/** Tool calls by id, from the assistant messages (bash running an MCP tool command must stay whole). */
function callsById(messages: Json[]): Map<string, { name: string; args: Json }> {
	const m = new Map<string, { name: string; args: Json }>();
	for (const msg of messages) {
		if (msg?.role !== "assistant" || !Array.isArray(msg.content)) continue;
		for (const b of msg.content) {
			if (b && b.type === "toolCall" && typeof b.id === "string") m.set(b.id, { name: String(b.name ?? ""), args: b.arguments });
		}
	}
	return m;
}

/** Why a tool result must stay whole, or "" when it may be hidden. Exported for tests. */
export function protectedReason(msg: Json, call: { name: string; args: Json } | undefined, s: Settings): string {
	if (msg.isError) return "error";
	const tool = String(msg.toolName ?? call?.name ?? "");
	if (/^mcp__/i.test(tool) || /^mcp[_:]/i.test(tool)) return "mcp";
	const cmd = call && call.args && typeof call.args.command === "string" ? call.args.command : "";
	if (/\bmcp__/.test(cmd)) return "mcp";
	if (!onlyText(msg.content)) return "non-text";
	const text = textOf(msg.content);
	if (Buffer.byteLength(text) < s.minBytes) return "small";
	if (text.split("\n").length <= s.head + s.tail + 5) return "few-lines";
	if (PROTECT.test(text)) return "keyword";
	return "";
}

export function stub(msg: Json, s: Settings): Json {
	const text = textOf(msg.content);
	const lines = text.split("\n");
	const hidden = lines.length - s.head - s.tail;
	const note =
		`[paas-context-prune: ${hidden} lines (${Buffer.byteLength(text)} bytes in all) of this old ${msg.toolName || "tool"} ` +
		`output are hidden from context to save space; it had no error, alert or warning words. Nothing is lost: ` +
		`context_tree_query {"id": "${msg.toolCallId}"} returns the full output (add "grep" to filter it).]`;
	return {
		...msg,
		content: [{ type: "text", text: [...lines.slice(0, s.head), note, ...lines.slice(lines.length - s.tail)].join("\n") }],
	};
}

export default function paasContextPrune(pi: Json): void {
	let s = settings();
	const pruned = new Set<string>(); // tool call ids hidden from context, stable once chosen
	const originals = new Map<string, { tool: string; text: string }>();
	let savedBytes = 0;

	// The status command is always there (paas's install check looks for it); it changes nothing in the prompt.
	pi.registerCommand("paas-prune", {
		description: "paas-context-prune: state and what was hidden (off by default; see docs/OMP.md Extensions)",
		handler: async (_args: string, ctx: Json) => {
			s = settings();
			const msg = s.on
				? `paas-context-prune is on: ${pruned.size} old tool outputs hidden (~${Math.round(savedBytes / 1024)} KB); ` +
					`keep-turns ${s.keepTurns}, min-bytes ${s.minBytes}, batch-bytes ${s.batchBytes}`
				: "paas-context-prune is off (context-prune = on in ~/.omp/agent/paas-extensions.conf turns it on)";
			ctx?.ui?.notify ? ctx.ui.notify(msg, "info") : console.log(msg);
		},
	});
	if (!s.on) return;

	const restore = (ctx: Json) => {
		pruned.clear();
		try {
			for (const e of ctx?.sessionManager?.getBranch?.() ?? []) {
				if (e?.type === "custom" && e.customType === ENTRY && Array.isArray(e.data?.ids)) for (const id of e.data.ids) pruned.add(id);
			}
		} catch {
			/* a fresh set: the next batch is chosen again from the same rules */
		}
	};
	pi.on("session_start", async (_e: Json, ctx: Json) => restore(ctx));
	pi.on("session_switch", async (_e: Json, ctx: Json) => restore(ctx));
	pi.on("session_branch", async (_e: Json, ctx: Json) => restore(ctx));

	pi.on("context", async (event: Json) => {
		const messages: Json[] = event.messages;
		if (!Array.isArray(messages) || !messages.length) return;
		const calls = callsById(messages);
		// the boundary: results after the keep-turns-th last real user message stay whole
		let seen = 0;
		let boundary = messages.length;
		for (let i = messages.length - 1; i >= 0; i--) {
			if (messages[i]?.role === "user" && !messages[i].synthetic && ++seen >= s.keepTurns) {
				boundary = i;
				break;
			}
		}
		if (seen < s.keepTurns) boundary = 0;
		const fresh: string[] = [];
		let freshBytes = 0;
		for (let i = 0; i < messages.length; i++) {
			const m = messages[i];
			if (m?.role !== "toolResult" || typeof m.toolCallId !== "string") continue;
			if (!originals.has(m.toolCallId) && onlyText(m.content)) originals.set(m.toolCallId, { tool: m.toolName, text: textOf(m.content) });
			if (i >= boundary || pruned.has(m.toolCallId)) continue;
			if (protectedReason(m, calls.get(m.toolCallId), s)) continue;
			fresh.push(m.toolCallId);
			freshBytes += Buffer.byteLength(textOf(m.content));
		}
		if (fresh.length && freshBytes >= s.batchBytes) {
			for (const id of fresh) pruned.add(id);
			try {
				pi.appendEntry(ENTRY, { ids: fresh });
			} catch {
				/* in memory only */
			}
		}
		if (!pruned.size) return;
		let changed = false;
		let saved = 0;
		const out = messages.map(m => {
			if (m?.role !== "toolResult" || !pruned.has(m.toolCallId) || !onlyText(m.content)) return m;
			const st = stub(m, s);
			saved += Buffer.byteLength(textOf(m.content)) - Buffer.byteLength(textOf(st.content));
			changed = true;
			return st;
		});
		savedBytes = saved;
		return changed ? { messages: out } : undefined;
	});

	const z = pi.zod;
	pi.registerTool({
		name: "context_tree_query",
		label: "Context tree query",
		description:
			"Return the full original text of an earlier tool output that paas-context-prune hid from context (its note names the id). Optional grep: only lines matching this regular expression, with line numbers.",
		parameters: z.object({
			id: z.string().describe("the tool call id from the [paas-context-prune ...] note"),
			grep: z.string().optional().describe("optional regular expression; only matching lines are returned"),
		}),
		approval: "read",
		async execute(_id: string, params: Json) {
			const o = originals.get(params.id);
			if (!o) return { content: [{ type: "text", text: `No hidden output with id ${params.id} in this session.` }], details: {}, isError: true };
			let text = o.text;
			if (params.grep) {
				let re: RegExp;
				try {
					re = new RegExp(params.grep, "i");
				} catch (e) {
					return { content: [{ type: "text", text: `Bad grep pattern: ${e}` }], details: {}, isError: true };
				}
				text = o.text
					.split("\n")
					.map((l, i) => (re.test(l) ? `${i + 1}: ${l}` : null))
					.filter(l => l !== null)
					.join("\n") || "(no matching lines)";
			}
			return { content: [{ type: "text", text }], details: { id: params.id, tool: o.tool } };
		},
	});
}
