/**
 * paas-loop-guard: stops a model that keeps making the same tool call. ON by default.
 *
 * Open models (DeepSeek through LiteLLM, especially at low effort or with a long context) can fall into a loop: the
 * same call with the same arguments again and again (`bash "."`, a tool name that does not exist, the same failing
 * read), each answered with the same error, until the person presses Stop. omp has no limit of its own on that.
 * In one reply (from the person's message until the model answers), counting identical calls (same tool, same
 * arguments):
 *   - at `warn` (default 3) the model gets a short note before its next step: it has made this exact call N times,
 *     with the last result, and must change its approach or answer;
 *   - at `stop` (default 6) the reply is stopped (as if the person pressed Stop) and the chat shows why.
 * A different call in between does not reset the count: loops often alternate two calls. Nothing is changed in the
 * session file except the note, which the model sees as a system note.
 *
 * Switch (one line): `loop-guard = off` in /etc/paas/omp/extensions.conf (team) or ~/.omp/agent/paas-extensions.conf
 * (person, wins), or PAAS_OMP_LOOP_GUARD=off in the environment (wins). Tunables, same places:
 *   loop-guard.warn = 3   identical calls before the note
 *   loop-guard.stop = 6   identical calls before the reply is stopped (0: never stop, only warn)
 * /paas-loop shows the state. Dependency-free (node:* only).
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Json = any;
const NAME = "loop-guard";
const NOTE_TYPE = "paas-loop-guard";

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
function int(v: string, def: number): number {
	const n = Number.parseInt(v, 10);
	return Number.isFinite(n) && n >= 0 ? n : def;
}

/** JSON with sorted keys, so `{"a":1,"b":2}` and `{"b":2,"a":1}` are the same call. */
function stable(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
	if (value && typeof value === "object") {
		return `{${Object.keys(value as Json)
			.sort()
			.map(k => `${JSON.stringify(k)}:${stable((value as Json)[k])}`)
			.join(",")}}`;
	}
	return JSON.stringify(value) ?? "null";
}

/** One tool call as text a person can read: `bash {"command":"."}`, cut to 160 characters. */
export function describeCall(name: string, args: unknown): string {
	const a = stable(args ?? {});
	const text = `${name || "(no name)"} ${a === "{}" ? "(no arguments)" : a}`;
	return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}

/** The calls of one reply, counted by tool and arguments. Exported for tests. */
export class LoopCounter {
	readonly counts = new Map<string, number>();
	/** The last result of each counted call, by its key; and each call id's key. */
	readonly lastResult = new Map<string, string>();
	readonly keyOfId = new Map<string, string>();
	warned = new Set<string>();
	stopped = false;
	constructor(
		readonly warnAt: number,
		readonly stopAt: number,
	) {}

	/** Counts one call; says what to do about it. */
	add(name: string, args: unknown): { key: string; count: number; action: "none" | "warn" | "stop" } {
		const key = `${name}\u0000${stable(args ?? {})}`;
		const count = (this.counts.get(key) ?? 0) + 1;
		this.counts.set(key, count);
		if (this.stopAt > 0 && count >= this.stopAt && !this.stopped) {
			this.stopped = true;
			return { key, count, action: "stop" };
		}
		if (this.warnAt > 0 && count >= this.warnAt && !this.warned.has(key)) {
			this.warned.add(key);
			return { key, count, action: "warn" };
		}
		return { key, count, action: "none" };
	}
}

function resultText(content: unknown): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return content
		.map((p: Json) => (p?.type === "text" && typeof p.text === "string" ? p.text : ""))
		.filter(Boolean)
		.join("\n");
}

/** The note the model gets at `warn`. Exported for tests. */
export function warnNote(call: string, count: number, last: string): string {
	const result = last.trim() ? `\nIts last result was:\n${last.trim().slice(0, 600)}` : "";
	return (
		`[paas-loop-guard] You have now made this exact tool call ${count} times in this reply: ${call}.${result}\n` +
		"Repeating it will give the same result. Do not call it again with the same arguments. Change your approach " +
		"(different arguments, another tool, or catalog_search to find the right one), or stop and tell the person " +
		"what you found and what is blocking you."
	);
}

export default function paasLoopGuard(pi: Json): void {
	const state = () => {
		const c = readConf();
		return {
			on: isOn(conf(c, NAME, "on")),
			warn: int(conf(c, `${NAME}.warn`, "3"), 3),
			stop: int(conf(c, `${NAME}.stop`, "6"), 6),
		};
	};
	let s = state();
	let warnings = 0;
	let stops = 0;
	pi.registerCommand("paas-loop", {
		description: "paas-loop-guard: state (warns, then stops, a model that repeats the same tool call)",
		handler: async (_args: string, ctx: Json) => {
			s = state();
			const msg = s.on
				? `paas-loop-guard is on: note at ${s.warn} identical calls, stop at ${s.stop || "never"}; ${warnings} note(s), ${stops} stop(s) so far`
				: "paas-loop-guard is off";
			ctx?.ui?.notify ? ctx.ui.notify(msg, "info") : console.log(msg);
		},
	});
	if (!s.on) return;

	// one counter per session (omp-host runs many chats in one process) and per reply
	const counters = new Map<string, LoopCounter>();
	const sessionKey = (ctx: Json): string => {
		try {
			return String(ctx?.sessionManager?.getSessionId?.() ?? "default");
		} catch {
			return "default";
		}
	};
	const counter = (ctx: Json): LoopCounter => {
		const key = sessionKey(ctx);
		let c = counters.get(key);
		if (!c) {
			c = new LoopCounter(s.warn, s.stop);
			counters.set(key, c);
		}
		return c;
	};

	pi.on("agent_start", async (_e: Json, ctx: Json) => {
		counters.set(sessionKey(ctx), new LoopCounter(s.warn, s.stop));
	});
	pi.on("agent_end", async (_e: Json, ctx: Json) => {
		counters.delete(sessionKey(ctx));
	});

	// what each call returned, for the note (unknown tools and bad arguments never reach `tool_result`)
	pi.on("tool_execution_end", async (e: Json, ctx: Json) => {
		const c = counters.get(sessionKey(ctx));
		const key = typeof e?.toolCallId === "string" ? c?.keyOfId.get(e.toolCallId) : undefined;
		if (c && key) c.lastResult.set(key, resultText(e?.result?.content));
	});

	// every finished assistant message, before its calls run: count them
	pi.on("message_end", async (e: Json, ctx: Json) => {
		try {
			const m = e?.message;
			if (m?.role !== "assistant" || !Array.isArray(m.content)) return;
			const c = counter(ctx);
			for (const part of m.content) {
				if (part?.type !== "toolCall") continue;
				const name = typeof part.name === "string" ? part.name : "";
				const { count, action, key } = c.add(name, part.arguments);
				if (typeof part.id === "string") c.keyOfId.set(part.id, key);
				if (action === "none") continue;
				const call = describeCall(name, part.arguments);
				if (action === "stop") {
					stops++;
					const why = `Stopped: the model made the same tool call ${count} times in this reply (${call}), so it was looping. Send a new message to go on.`;
					// shown in the chat (paas-ui shows an "error" notice as an error card); then the reply is stopped
					ctx?.ui?.notify?.(`paas-loop-guard: ${why}`, "error");
					ctx?.abort?.();
					return;
				}
				warnings++;
				pi.sendMessage(
					{ customType: NOTE_TYPE, content: warnNote(call, count, c.lastResult.get(key) ?? ""), display: false },
					{ deliverAs: "aside" },
				);
			}
		} catch {
			// fail open: a guard error must never break the chat
		}
	});
}
