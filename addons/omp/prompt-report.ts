// omp-prompt-report: what fills the first request of a fresh omp chat, before and after paas's extensions change it.
//
//   omp-prompt-report [--json] [--show] [--cwd DIR]     (run as the person; the web UI's chats run in ~/chats)
//
// Builds a session the way `omp render-system` does (settings, model, context files, skills, rules, extensions, MCP
// servers), then runs the extensions' before_agent_start hooks once, as the first message of a chat does (that is
// where paas-smart-picker puts big groups behind catalog_search). Prints the token estimate per part of the system
// prompt and per tool schema. Nothing is sent to a model and nothing is saved. Tokens are estimated as characters / 4
// (the A/B mock's measure; DeepSeek's tokenizer is close for English, Hebrew costs more per character).
// --show prints the system prompt as sent (after the extensions), --json one machine-readable object.
import * as path from "node:path";
import { ModelRegistry } from "@oh-my-pi/pi-coding-agent/config/model-registry";
import { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { initializeWithSettings } from "@oh-my-pi/pi-coding-agent/discovery";
import {
	buildSessionOptions,
	disposeSessionQuietly,
	resolveScopedModels,
	writeStartupWarning,
} from "@oh-my-pi/pi-coding-agent/main";
import { createAgentSession, discoverAuthStorage } from "@oh-my-pi/pi-coding-agent/sdk";
import { toolSchemaFragments } from "@oh-my-pi/pi-coding-agent/session/context-usage";
import { SessionManager } from "@oh-my-pi/pi-coding-agent/session/session-manager";
import { parseArgs } from "@oh-my-pi/pi-coding-agent/cli/args";
import { initializeExtensions } from "@oh-my-pi/pi-coding-agent/modes/runtime-init";

type Json = any;
const argv = process.argv.slice(2);
const asJson = argv.includes("--json");
const show = argv.includes("--show");
const ci = argv.indexOf("--cwd");
if (ci >= 0 && argv[ci + 1]) process.chdir(path.resolve(argv[ci + 1]));
const tok = (s: string) => Math.round(s.length / 4);

/** The system prompt cut into named parts: headings, context files, MCP command lines per server, skills. */
export function parts(text: string): { name: string; chars: number }[] {
	const out = new Map<string, number>();
	const add = (k: string, n: number) => out.set(k, (out.get(k) ?? 0) + n);
	let section = "(start)";
	let file = "";
	let inSkills = false;
	for (const line of text.split("\n")) {
		const n = line.length + 1;
		const f = /^<file path="([^"]+)">/.exec(line);
		if (f) file = f[1];
		if (file) {
			add(`context file ${file}`, n);
			if (line.startsWith("</file>")) file = "";
			continue;
		}
		if (/^<skills>/.test(line)) inSkills = true;
		if (inSkills) {
			add("skills list", n);
			if (/^<\/skills>/.test(line)) inSkills = false;
			continue;
		}
		const h = /^(#{1,3}) (.+)/.exec(line);
		if (h) section = h[2].trim();
		const mcp = /`mcp__([A-Za-z0-9-]+?)_[A-Za-z0-9_-]+`/.exec(line);
		if (mcp && /^\s*- /.test(line)) {
			add(`MCP commands: ${mcp[1]}`, n);
			continue;
		}
		const grp = /^- \*\*([^*]+)\*\* \(\d+ (tool|skill|doc)s?\)/.exec(line);
		if (grp) {
			add(`smart-picker group lines`, n);
			continue;
		}
		add(section, n);
	}
	return [...out.entries()].map(([name, chars]) => ({ name, chars })).sort((a, b) => b.chars - a.chars);
}

const launch = parseArgs([]);
const cwd = process.cwd();
const settings = await Settings.init({ cwd });
const authStorage = await discoverAuthStorage(undefined, { settings });
const modelRegistry = new ModelRegistry(authStorage, undefined, { settings });
initializeWithSettings(settings);
const hydrate = modelRegistry.createStartupModelCacheHydrator();
const scoped = await resolveScopedModels(launch, modelRegistry, settings, hydrate);
const options = await buildSessionOptions(launch, scoped, SessionManager.inMemory(cwd), modelRegistry, settings, writeStartupWarning, hydrate);
// as the web UI's chats are made (omp-host: rpc-like, MCP on)
const { session } = await createAgentSession({
	...options,
	authStorage,
	modelRegistry,
	settings,
	hasUI: true,
	allowSessionModelFallback: true,
	settingsApproval: true,
	tuiTranscript: true,
	printMode: false,
	cacheWarming: "off",
} as Json);
let code = 0;
try {
	await session.loadDeferredExtensions();
	await session.startPendingMCPDiscovery();
	// the extensions get their runtime as a chat gives it (getAllTools, getActiveTools), then session_start
	await initializeExtensions(session, { mode: "print", reportSendError: () => {}, reportRuntimeError: () => {} });
	const base: string[] = session.baseSystemPrompt ?? [];
	let after = base;
	let hookError = "";
	try {
		const r = await session.extensionRunner?.emitBeforeAgentStart("hello", undefined, base);
		if (r?.systemPrompt) after = r.systemPrompt;
	} catch (e) {
		hookError = String(e instanceof Error ? e.message : e);
	}
	const prune = session.agent.prunesToolDescriptions?.(session.model) ?? false;
	const tools = (session.agent.state.tools as Json[]).map(t => {
		const { display = [] } = toolSchemaFragments(t, { displayIndent: 0, pruneDescriptions: prune });
		return { name: String(t.name), chars: display.join("\n").length };
	}).sort((a, b) => b.chars - a.chars);
	const baseText = base.join("\n\n");
	const afterText = after.join("\n\n");
	const toolChars = tools.reduce((a, t) => a + t.chars, 0);
	const report = {
		cwd,
		model: session.model ? `${session.model.provider}/${session.model.id}` : null,
		tokens: {
			system_before_extensions: tok(baseText),
			system_sent: tok(afterText),
			tool_schemas: tok(" ".repeat(toolChars)),
			first_request_estimate: tok(afterText) + Math.round(toolChars / 4),
		},
		parts: parts(afterText).map(p => ({ ...p, tokens: Math.round(p.chars / 4) })),
		parts_before_extensions: parts(baseText).map(p => ({ ...p, tokens: Math.round(p.chars / 4) })),
		tools: tools.map(t => ({ ...t, tokens: Math.round(t.chars / 4) })),
		hook_error: hookError || undefined,
	};
	if (show) process.stdout.write(afterText + "\n");
	else if (asJson) process.stdout.write(JSON.stringify(report, null, 2) + "\n");
	else {
		const t = report.tokens;
		const w = (n: number) => String(n).padStart(7);
		const lines = [
			`omp first request in ${cwd} (model ${report.model ?? "?"}), tokens ~ characters / 4`,
			`${w(t.first_request_estimate)}  total: system prompt + tool schemas (the message itself not counted)`,
			`${w(t.system_sent)}  system prompt as sent (${t.system_before_extensions} before the extensions; the difference is the smart picker)`,
			`${w(t.tool_schemas)}  tool schemas (${tools.length} tools)`,
			"",
			"System prompt, biggest parts first:",
			...report.parts.filter(p => p.tokens >= 50).map(p => `${w(p.tokens)}  ${p.name}`),
			"",
			"Tool schemas, biggest first:",
			...report.tools.filter(x => x.tokens >= 100).map(x => `${w(x.tokens)}  ${x.name}`),
		];
		if (hookError) lines.push("", `An extension's before_agent_start failed: ${hookError}`);
		process.stdout.write(lines.join("\n") + "\n");
	}
} catch (e) {
	process.stderr.write(`omp-prompt-report: ${e instanceof Error ? e.stack : e}\n`);
	code = 1;
} finally {
	await disposeSessionQuietly(session);
}
process.exit(code);
