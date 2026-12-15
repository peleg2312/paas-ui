// omp-host: several omp chat sessions in ONE Bun process (one per person), instead of one `omp --mode rpc`
// process per chat. Every omp process loads the same 21 MB of JavaScript and builds the same model catalog,
// settings and tool registry; here that is paid once and each further chat costs only its own state.
//
//   bun /opt/paas/omp/app/omp-host.ts [omp flags, e.g. --offline --no-title]
//
// It boots omp exactly as `omp acp` does (omp's own multi-session mode, so settings, model scope, extensions
// and per-workspace rules are resolved by omp itself) but speaks a small JSON-lines protocol carrying omp's
// native session events, the same events `omp --mode rpc` prints, each tagged with the chat it belongs to.
//
// stdin, one JSON object per line ("sid" names a chat; for a new chat it becomes omp's session id, a lowercase
// UUID as for `--session-id`):
//   {"type":"open","sid":S,"cwd":"/abs","model":"provider/id"?,"thinking":"high"?,"approval":"write"?}
//   {"type":"prompt","sid":S,"id":"msg-1","message":"...","plan":true?,"editFrom":E?}   plan: omp's plan mode on/off from
//                                     this prompt on; editFrom: the user entry this message replaces (rewound past first)
//   {"type":"abort","sid":S}
//   {"type":"set_thinking_level","sid":S,"level":"high"}
//   {"type":"close","sid":S}
//   {"type":"extension_ui_response","sid":S,"id":..,...}   the answer to a dialog, as in `omp --mode rpc`
//   {"type":"prewarm","cwd":"/abs"}   make a spare session for that folder now (the person opened the chat view or
//                                     picked omp), so the chat's first "open" only binds it: its id, model, approval,
//                                     dialogs and extensions. One spare at a time; it goes after OMP_HOST_SPARE_MINUTES
// "open" may also carry "fresh": true (a new chat: no transcript to look for), "events" (event types to forward,
// null: all), "messageUpdates" ("delta"|"full") and "askDialog" (bool); the defaults are what the web UI asks
// `omp --mode rpc` for (see DEFAULT_EVENTS).
// stdout: {"type":"ready"} once, {"type":"warm","cwd":..,"ok":bool,"ms":..} per prewarm, then per chat
//   {"type":"opened","sid":S,"sessionId":..,"sessionFile":..,"resumed":bool} or {"type":"open_error","sid":S,"error":..}
//   {"sid":S, ...event}  omp's session events exactly as `omp --mode rpc` prints them after `set_event_filter`
//                        (omp's own forwarder: message ids, delta projection of message_update), so thinking,
//                        tool calls as they are written, a tool's live output and its result details all stream
//   {"sid":S,"type":"extension_ui_request",...}  omp's dialogs (tool approvals, select, confirm, ask, ...) and
//                        notices, as in `omp --mode rpc`; dialogs wait for the chat's extension_ui_response
//   {"type":"prompt_result","sid":S,"id":..,"status":"completed"|"error","error":{"message":..}?}
//   {"type":"closed","sid":S}
// While any prompt runs, the host keeps a busy marker, $OMP_HOST_BUSY_DIR (default ~/.omp/run)/busy-<pid>, so the
// gate's idle stop and `paas-user refresh` (server/gate.js, server/paas-user) wait for the reply instead of killing it;
// an idle (prewarmed) host has none, so it does not keep the web UI awake. They check that the pid is alive.
// Prompts of different chats run concurrently; a chat's own prompts run one after another. Each chat has its own
// UI context, so a dialog of one chat never blocks another; closing or aborting a chat cancels its open dialogs.
// stdin closing ends the process after every session is flushed.
// Model switches (`paas-model use/apply` + `paas-omp sync` rewrite ~/.omp/agent/models.yml and config.yml): each
// "open" and "prewarm" first compares those files' mtime+size with what the host last loaded; on a change it re-reads
// them (settings, model registry, the key commands' cached results) and drops the spare, so the chat opened next
// uses the new model and key. Chats already open keep the session (and model) they have.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parseArgs } from "@oh-my-pi/pi-coding-agent/cli/args";
import { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { getAgentDir } from "@oh-my-pi/pi-utils";
import { runRootCommand } from "@oh-my-pi/pi-coding-agent/main";
import { createAgentSession } from "@oh-my-pi/pi-coding-agent/sdk";
import { resolveResumeTarget } from "@oh-my-pi/pi-coding-agent/session/session-listing";
import { cfgToolsApprovalMode } from "@oh-my-pi/pi-coding-agent/tools/settings";
import { readPlanFile } from "@oh-my-pi/pi-coding-agent/plan-mode/plan-files";
import { initializeExtensions } from "@oh-my-pi/pi-coding-agent/modes/runtime-init";
import { RpcSessionEventForwarder } from "@oh-my-pi/pi-coding-agent/modes/rpc/rpc-session-events";
import {
	RpcPendingExtensionRequests,
	requestRpcAskDialog,
	requestRpcDialog,
	requestRpcEditor,
	requestRpcFormDialog,
	requestRpcInput,
	requestRpcSelect,
} from "@oh-my-pi/pi-coding-agent/modes/rpc/rpc-mode";

// paas-claude-hooks: runs SessionStart once per web chat (when the session gets the chat's id), not for spares
process.env.PAAS_OMP_HOST = "1";

type Json = Record<string, any>;
type Factory = (cwd: string, options?: { interactivePrompts?: boolean }) => Promise<any>;
type Output = (frame: Json) => void;

const APPROVAL_MODES = new Set(["always-ask", "always-ask-cached", "write", "yolo"]);
const THINKING_LEVELS = new Set(["off", "minimal", "low", "medium", "high", "xhigh", "max"]);
/** What the web UI draws, as it asks `omp --mode rpc` with set_event_filter. */
const DEFAULT_EVENTS = ["message_update", "message_end", "tool_execution_start", "tool_execution_update", "tool_execution_end", "auto_compaction_start", "auto_compaction_end", "auto_retry_start", "auto_retry_end"];
/** The largest dialog frame (an `ask` tool HTML form) the host sends whole. */
const MAX_DIALOG_FRAME_BYTES = 8 * 1024 * 1024;
/** A spare session unused this long is dropped (it would carry rules and skills read that long ago). */
const SPARE_MAX_AGE_MS = Math.max(0.1, Number(process.env.OMP_HOST_SPARE_MINUTES) || 10) * 60_000;
/** How long a spare waits for slow MCP servers, so the first prompt carries every server's tools. */
const SPARE_MCP_WAIT_MS = 5_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// stdout is the protocol channel: anything else omp or an extension prints goes to stderr
const protocolOut = process.stdout;
const write = (frame: Json) => {
	protocolOut.write(`${JSON.stringify(explainGatewayRefusal(frame))}\n`);
};

/**
 * An LLM gateway that admits only Claude Code (it checks for Claude Code's own system prompt) refuses omp with a bare
 * "403 client not allowed: not_whitelisted" or similar. omp cannot pass that check, so the error says what to do
 * instead of leaving the person with a refusal (or a retry loop) that reads like a key problem.
 */
const GATEWAY_ONLY = /not_whitelisted|client not allowed|claude code (users )?only|only (for )?claude code|restricted to claude code/i;
const GATEWAY_HINT =
	"This model gateway admits only Claude Code, so omp cannot use it (Claude chats are not affected). " +
	"An admin can give omp an OpenAI-style LiteLLM address instead: paas headroom openai-upstream <url> " +
	"(through Headroom) or omp.url in /etc/paas/paas.yaml, then paas apply. The gateway said: ";
const ERROR_FRAMES = new Set(["message_end", "turn_end", "agent_end", "auto_retry_start", "auto_retry_end", "prompt_result"]);
function explainGatewayRefusal(frame: Json): Json {
	if (!frame || !ERROR_FRAMES.has(frame.type)) return frame;
	const fix = (v: unknown, depth: number): unknown => {
		if (typeof v === "string") return GATEWAY_ONLY.test(v) && !v.startsWith(GATEWAY_HINT) ? GATEWAY_HINT + v : v;
		if (!v || typeof v !== "object" || depth > 3) return v;
		if (Array.isArray(v)) return v;
		let out: Json | undefined;
		for (const [k, x] of Object.entries(v as Json)) {
			if (!/^(errorMessage|error|message|assistantMessageEvent)$/.test(k)) continue;
			const y = fix(x, depth + 1);
			if (y !== x) (out ??= { ...(v as Json) })[k] = y;
		}
		return out ?? v;
	};
	return fix(frame, 0) as Json;
}
console.log = (...args: unknown[]) => process.stderr.write(`${args.map(String).join(" ")}\n`);

/** One chat: its omp session and its queue of prompts. */
interface Chat {
	sid: string;
	session: any;
	queue: Promise<unknown>;
	unsubscribe: () => void;
	closing: boolean;
	/** Its dialogs waiting for an extension_ui_response. */
	dialogs: RpcPendingExtensionRequests;
	ui: { askDialogEnabled: boolean };
	output: Output;
	/** Plan mode was on before in this chat (omp words its plan prompt for a re-entry). */
	planEntered?: boolean;
}
const chats = new Map<string, Chat>();
/** Opens in flight, so a prompt sent right after `open` waits for it. */
const opening = new Map<string, Promise<Chat | undefined>>();
/** Closes in flight: reopening a chat waits until its session file is released. */
const closing = new Map<string, Promise<void>>();

/**
 * One chat's UI context, as `omp --mode rpc` builds it (RpcExtensionUIContext in modes/rpc/rpc-mode.ts) with omp's
 * own request helpers, but every frame tagged with the chat. Tool approvals arrive as `select` with `approval: true`.
 */
function createChatUIContext(dialogs: RpcPendingExtensionRequests, output: Output, askDialog: boolean): any {
	const fireAndForget = (fields: Json) => output({ type: "extension_ui_request", id: crypto.randomUUID(), ...fields });
	const ui: any = {
		supportsEditor: true,
		askDialogEnabled: askDialog,
		get askDialog() {
			if (!ui.askDialogEnabled) return undefined;
			return (questions: any, options: any) => requestRpcAskDialog(dialogs, output, questions, options);
		},
		get formDialog() {
			return (html: string, options: any) => requestRpcFormDialog(dialogs, output, MAX_DIALOG_FRAME_BYTES, html, options);
		},
		select: (title: string, options: any[], dialogOptions?: any) => requestRpcSelect(dialogs, output, title, options, dialogOptions),
		confirm: (title: string, message: string, dialogOptions?: any) =>
			requestRpcDialog(
				dialogs,
				output,
				dialogOptions,
				false,
				{ method: "confirm", title, message, timeout: dialogOptions?.timeout },
				(response: any) => {
					if (response?.cancelled) {
						if (response.timedOut) dialogOptions?.onTimeout?.();
						return false;
					}
					return "confirmed" in response ? Boolean(response.confirmed) : false;
				},
			),
		input: (title: string, placeholder?: string, dialogOptions?: any) => requestRpcInput(dialogs, output, title, placeholder, dialogOptions),
		editor: (title: string, prefill?: string, dialogOptions?: any, editorOptions?: any) =>
			requestRpcEditor(dialogs, output, title, prefill, dialogOptions, editorOptions),
		notify: (message: string, type?: string) => fireAndForget({ method: "notify", message, notifyType: type }),
		setStatus: (key: string, text: string | undefined) => fireAndForget({ method: "setStatus", statusKey: key, statusText: text }),
		setWidget: (key: string, content: unknown, options?: any) => {
			if (content === undefined || Array.isArray(content)) {
				fireAndForget({ method: "setWidget", widgetKey: key, widgetLines: content, widgetPlacement: options?.placement });
			}
		},
		setEditorText: (text: string) => fireAndForget({ method: "set_editor_text", text }),
		pasteToEditor: (text: string) => ui.setEditorText(text),
		getEditorText: () => "",
		onTerminalInput: () => () => {},
		rerenderMessage: () => {},
		refreshTranscript: () => {},
		getLinkClicksAvailable: () => false,
		setWorkingMessage: () => {},
		setFooter: () => {},
		setHeader: () => {},
		setTitle: () => {},
		custom: async () => undefined,
		addAutocompleteProvider: () => {},
		getAllThemes: async () => [],
		getTheme: async () => undefined,
		setTheme: async () => ({ success: false, error: "Theme switching is not supported in omp-host" }),
		getToolsExpanded: () => false,
		setToolsExpanded: () => {},
	};
	return ui;
}

async function findSessionFile(session: any, sid: string): Promise<string | undefined> {
	try {
		const sm = session.sessionManager;
		const target = await resolveResumeTarget(sid, sm.getCwd(), sm.getSessionDir() || undefined, {
			allowGlobalFallback: true,
		});
		return target?.session?.path;
	} catch {
		return undefined;
	}
}

async function applyModel(session: any, spec: string | undefined) {
	if (!spec || spec === "default") return;
	const slash = spec.indexOf("/");
	const provider = slash > 0 ? spec.slice(0, slash) : undefined;
	const id = slash > 0 ? spec.slice(slash + 1) : spec;
	const find = () =>
		session.getAvailableModels().find((m: any) => m.id === id && (provider === undefined || m.provider === provider));
	let model = find();
	if (!model) {
		await session.modelRegistry.awaitBackgroundRefresh();
		model = find();
	}
	if (!model) throw new Error(`Model not found: ${spec}`);
	await session.setModel(model);
}

/** Each session's own MCP manager, as createAgentSession returned it (see the end of this file). */
const mcpManagers = new WeakMap<object, any>();

/**
 * A session made before the chat that will use it (prewarm): omp's per-folder work (settings, rules, skills,
 * context files, tools, extensions loaded, MCP servers connected, the model's key read) is done, and what is
 * per chat (session id or resumed transcript, model, thinking, approval, UI, session_start) is left to `open`.
 */
interface Spare {
	cwd: string;
	created: Promise<any | undefined>;
	timer?: ReturnType<typeof setTimeout>;
	/** Resolved when a chat takes it: the chat does not wait for the MCP servers' extra time. */
	taken: PromiseWithResolvers<void>;
}
let spare: Spare | undefined;

function makeSpare(factory: Factory, cwd: string): Spare {
	const taken = Promise.withResolvers<void>();
	const made: Spare = {
		cwd,
		taken,
		created: (async () => {
			const created = await freshSession(factory, cwd, { interactivePrompts: true });
			const session = created.session ?? created;
			// What the first prompt would wait for: MCP servers still connecting (omp's 250 ms startup window
			// leaves slow ones to later turns) and the model's key (a command such as paas-model api-key)
			const mcp = mcpManagers.get(session)?.waitForStartup?.(SPARE_MCP_WAIT_MS);
			await Promise.race([Promise.resolve(mcp).catch(() => {}), taken.promise]);
			if (session.model) await session.modelRegistry?.getApiKey?.(session.model, session.sessionId).catch(() => {});
			return created;
		})().catch((error) => {
			process.stderr.write(`omp-host: prewarm ${cwd}: ${error instanceof Error ? error.message : error}\n`);
			return undefined;
		}),
	};
	made.timer = setTimeout(() => {
		if (spare === made) dropSpare();
	}, SPARE_MAX_AGE_MS);
	made.timer.unref?.();
	return made;
}

function dropSpare() {
	const old = spare;
	spare = undefined;
	if (!old) return;
	clearTimeout(old.timer);
	void old.created.then((created) => (created?.session ?? created)?.dispose?.()).catch(() => {});
}

async function prewarm(factory: Factory, cmd: Json) {
	const started = performance.now();
	const cwd = path.resolve(typeof cmd.cwd === "string" && cmd.cwd ? cmd.cwd : process.cwd());
	try {
		if (!fs.statSync(cwd).isDirectory()) throw new Error("not a folder");
	} catch {
		return write({ type: "warm", cwd, ok: false });
	}
	await reloadIfChanged();
	if (spare?.cwd !== cwd) {
		dropSpare();
		spare = makeSpare(factory, cwd);
	}
	const created = await spare.created;
	write({ type: "warm", cwd, ok: Boolean(created), ms: Math.round(performance.now() - started) });
}

/** The spare for this folder, taken (still being made, it is awaited: that is still sooner than a new one). */
async function takeSpare(cwd: string): Promise<any | undefined> {
	if (!spare || spare.cwd !== cwd) return undefined;
	const taken = spare;
	spare = undefined;
	clearTimeout(taken.timer);
	taken.taken.resolve();
	return taken.created;
}

/** The person's omp config files a model switch rewrites (paas-omp sync); their stamp is what the host loaded. */
const CONFIG_FILES = ["models.yml", "models.yaml", "config.yml", "config.yaml"];
function configStamp(): string {
	let dir: string;
	try {
		dir = getAgentDir();
	} catch {
		return "";
	}
	return CONFIG_FILES.map((name) => {
		try {
			const st = fs.statSync(path.join(dir, name));
			return `${st.mtimeMs}:${st.size}`;
		} catch {
			return "-";
		}
	}).join("|");
}
/** Stamp of the files as last loaded (taken before omp boots: a write during boot only costs one extra reload). */
let loadedStamp = configStamp();
/** The model registry every session shares (omp's ACP factory passes the launch's one to each createAgentSession). */
let sharedRegistry: any;
/** A change was seen before any session existed, so before the registry was known: reload it with the next one. */
let registryStale = false;
let reloading: Promise<void> | undefined;

async function refreshRegistry(registry: any) {
	// offline: models.yml only, no catalog fetches; refreshCommandCredentials: the next key read runs the key
	// command again (its result is cached for the process's life; a new profile has another key)
	await registry.refresh("offline", { refreshCommandCredentials: true });
}

/**
 * Headroom on or off, or its upstream changed (paas-kit rewrites /etc/paas-kit/route.json; its watch does when Headroom
 * stops answering): the launcher pointed models.yml at the route once, at start, so a long-lived host kept the old
 * address until it was killed. Each open and prewarm compares route.json's stamp and, on a change, runs the
 * launcher's `paas-omp route -q` again (file reads only, ~30 ms); its new models.yml is then reloaded below.
 */
const ROUTE_FILE = process.env.PAAS_KIT_ROUTE || "/etc/paas-kit/route.json";
const ROUTE_CMD = process.env.PAAS_OMP_SYNC || "/opt/paas/bin/paas-omp";
const routeStampOf = () => {
	try {
		const st = fs.statSync(ROUTE_FILE);
		return `${st.mtimeMs}:${st.size}`;
	} catch {
		return "-";
	}
};
let routeStamp = routeStampOf();
function followRoute() {
	const now = routeStampOf();
	if (now === routeStamp) return;
	routeStamp = now;
	try {
		const r = Bun.spawnSync([ROUTE_CMD, "route", "-q"], { stdin: "ignore", stdout: "ignore", stderr: "pipe", timeout: 10_000 });
		if (r.exitCode !== 0) process.stderr.write(`omp-host: ${ROUTE_CMD} route -q: exit ${r.exitCode} ${r.stderr?.toString().trim() ?? ""}\n`);
		else process.stderr.write("omp-host: the model route changed (Headroom on/off): new chats use it\n");
	} catch (error) {
		process.stderr.write(`omp-host: ${ROUTE_CMD} route -q: ${error instanceof Error ? error.message : error}\n`);
	}
}

/** Re-read the person's omp config when paas-omp sync changed it since it was loaded (see the header). */
function reloadIfChanged(): Promise<void> {
	if (reloading) return reloading;
	followRoute();
	const now = configStamp();
	if (now === loadedStamp) return Promise.resolve();
	reloading = (async () => {
		loadedStamp = now; // a file that fails to load is not retried at every open: the next write is
		dropSpare(); // built from the old files
		try {
			await Settings.instance.reloadFromDisk();
		} catch (error) {
			process.stderr.write(`omp-host: reloading config.yml: ${error instanceof Error ? error.message : error}\n`);
		}
		try {
			if (sharedRegistry) await refreshRegistry(sharedRegistry);
			else registryStale = true;
		} catch (error) {
			process.stderr.write(`omp-host: reloading models.yml: ${error instanceof Error ? error.message : error}\n`);
		}
		process.stderr.write("omp-host: omp config changed on disk: new chats use it\n");
	})().finally(() => {
		reloading = undefined;
	});
	return reloading;
}

/** The factory, after a config reload when the files changed (open and prewarm call it). */
async function freshSession(factory: Factory, cwd: string, options?: { interactivePrompts?: boolean }): Promise<any> {
	await reloadIfChanged();
	const created = await factory(cwd, options);
	if (!registryStale || !sharedRegistry) return created;
	// the first session made after an early change: it was resolved against the old registry, now known
	registryStale = false;
	await refreshRegistry(sharedRegistry).catch((error: unknown) =>
		process.stderr.write(`omp-host: reloading models.yml: ${error instanceof Error ? error.message : error}\n`),
	);
	await (created.session ?? created)?.dispose?.().catch(() => {});
	return factory(cwd, options);
}

async function openChat(factory: Factory, cmd: Json): Promise<Chat | undefined> {
	const { sid } = cmd;
	const cwd = path.resolve(typeof cmd.cwd === "string" && cmd.cwd ? cmd.cwd : process.cwd());
	let session: any;
	try {
		if (!fs.statSync(cwd).isDirectory()) throw new Error(`not a folder: ${cwd}`);
		// interactivePrompts: the chat has a UI (below), so tools may ask, as with `omp --mode rpc`
		await reloadIfChanged(); // a changed config drops the spare: it was built from the old files
		const created = (await takeSpare(cwd)) ?? (await freshSession(factory, cwd, { interactivePrompts: true }));
		session = created.session ?? created;
		if (typeof cmd.approval === "string" && APPROVAL_MODES.has(cmd.approval)) {
			cfgToolsApprovalMode.override(session.settings, cmd.approval);
		}
		// The chat's own transcript: resumed when omp has it, else started under the chat's id
		let resumed = false;
		// a chat the web UI has just made up an id for has no transcript yet: skip the search through every session
		const existing = cmd.fresh === true ? undefined : await findSessionFile(session, sid);
		if (existing) {
			resumed = await session.switchSession(existing);
			if (!resumed) throw new Error(`could not open session ${sid}`);
		} else if (UUID.test(sid)) {
			await session.newSession({ sessionId: sid, drop: true });
		}
		await applyModel(session, cmd.model);
		if (typeof cmd.thinking === "string" && THINKING_LEVELS.has(cmd.thinking)) session.setThinkingLevel(cmd.thinking);
		const output: Output = (frame) => write({ sid, ...frame });
		const dialogs = new RpcPendingExtensionRequests();
		const ui = createChatUIContext(dialogs, output, cmd.askDialog !== false);
		created.setToolUIContext?.(ui, true);
		// Extensions get the chat's UI as in rpc mode (omp's ACP factory leaves them to the ACP client)
		await initializeExtensions(session, {
			mode: "rpc",
			uiContext: ui,
			reportSendError: (action, err) => output({ type: "extension_error", event: action, error: err.message }),
			reportRuntimeError: (err) => output({ type: "extension_error", extensionPath: err.extensionPath, event: err.event, error: err.error }),
		});
		// omp's rpc forwarder: the same frames `omp --mode rpc` prints after set_event_filter
		const forwarder = new RpcSessionEventForwarder(output as any);
		const events = cmd.events === null ? null : Array.isArray(cmd.events) ? cmd.events.map(String) : DEFAULT_EVENTS;
		forwarder.setFilter(events, cmd.messageUpdates === "full" ? "full" : "delta");
		const chat: Chat = { sid, session, queue: Promise.resolve(), unsubscribe: () => {}, closing: false, dialogs, ui, output };
		chat.unsubscribe = session.subscribe((event: Json) => forwarder.forward(event as any));
		chats.set(sid, chat);
		write({ type: "opened", sid, sessionId: session.sessionId, sessionFile: session.sessionFile, resumed });
		return chat;
	} catch (error) {
		write({ type: "open_error", sid, error: error instanceof Error ? error.message : String(error) });
		await session?.dispose?.().catch(() => {});
		return undefined;
	}
}

/**
 * The busy marker: present while at least one prompt runs. Each prompt holds it from start to result; the file goes
 * with the last one, and on exit. A marker left by a host that crashed names a dead pid, which the readers ignore.
 */
const BUSY_DIR = process.env.OMP_HOST_BUSY_DIR || path.join(process.env.HOME || os.homedir(), ".omp", "run");
const BUSY_FILE = path.join(BUSY_DIR, `busy-${process.pid}`);
let promptsRunning = 0;
function setBusy(delta: number) {
	promptsRunning = Math.max(0, promptsRunning + delta);
	try {
		if (delta > 0 && promptsRunning === 1) {
			fs.mkdirSync(BUSY_DIR, { recursive: true, mode: 0o700 });
			fs.writeFileSync(BUSY_FILE, `${process.pid}\n`);
		} else if (promptsRunning === 0) {
			fs.rmSync(BUSY_FILE, { force: true });
		}
	} catch (error) {
		process.stderr.write(`omp-host: busy marker ${BUSY_FILE}: ${error instanceof Error ? error.message : error}\n`);
	}
}
process.on("exit", () => {
	try {
		fs.rmSync(BUSY_FILE, { force: true });
	} catch {}
});
// markers of hosts that are gone (crash, kill -9): removed at start so the folder does not fill up
try {
	for (const name of fs.readdirSync(BUSY_DIR)) {
		const pid = Number(/^busy-(\d+)$/.exec(name)?.[1]);
		if (!pid || pid === process.pid) continue;
		try {
			process.kill(pid, 0);
		} catch (error: any) {
			if (error?.code === "ESRCH") fs.rmSync(path.join(BUSY_DIR, name), { force: true });
		}
	}
} catch {}

/**
 * omp's own plan mode, per prompt ("plan": true|false on the prompt), as omp's ACP mode runs it: tools are read-only
 * except the plan file (omp's plan guard), the plan prompt is added to the turn, and the model submits its plan with
 * `propose <slug>`. The plan is then shown to the person as a select dialog that carries the plan
 * ({"method":"select","plan":{title,content,path},"options":[PLAN_APPROVE, PLAN_REFINE]}), which the web UI draws as
 * its plan card. Approved: plan mode ends, omp gets the plan as its reference and builds it in the same turn. Anything
 * else (keep planning, closed, aborted) keeps plan mode on, with the person's note, if any, for the next draft.
 */
const PLAN_APPROVE = "Approve and build";
const PLAN_REFINE = "Keep planning";
const PLAN_FILE_DEFAULT = "local://PLAN.md";

function setPlanMode(chat: Chat, on: boolean) {
	const { session } = chat;
	if (typeof session.setPlanModeState !== "function") return;
	const current = session.getPlanModeState?.();
	if (on) {
		if (current?.enabled) return;
		const planFilePath = current?.planFilePath ?? PLAN_FILE_DEFAULT;
		session.setPlanModeState({ enabled: true, planFilePath, workflow: current?.workflow ?? "parallel", reentry: chat.planEntered === true });
		session.setPlanProposalHandler?.((title: string) => proposePlan(chat, title));
		session.sessionManager?.appendModeChange?.("plan", { planFilePath });
		chat.planEntered = true;
	} else if (current?.enabled) {
		session.setPlanProposalHandler?.(null);
		session.setPlanModeState(undefined);
		session.sessionManager?.appendModeChange?.("none");
	}
}

async function proposePlan(chat: Chat, title: string): Promise<any> {
	const { session } = chat;
	// omp's own check: plan mode on, and the plan file the slug names (or the newest one) exists
	const prepared = await session.preparePlanForReview(title);
	const { planFilePath, title: planTitle } = prepared.details;
	const content =
		(await readPlanFile(planFilePath, {
			localProtocolOptions: {
				getArtifactsDir: () => session.sessionManager.getArtifactsDir(),
				getSessionId: () => session.sessionManager.getSessionId(),
			},
			cwd: session.sessionManager.getCwd(),
		})) ?? "";
	const answer: { approved: boolean; note: string } = await requestRpcDialog(
		chat.dialogs,
		chat.output,
		undefined,
		{ approved: false, note: "" },
		{ method: "select", title: `Plan: ${planTitle}`, options: [PLAN_APPROVE, PLAN_REFINE], plan: { title: planTitle, content, path: planFilePath } },
		(response: any) => ({
			approved: response?.cancelled !== true && response?.value === PLAN_APPROVE,
			note: typeof response?.note === "string" ? response.note.trim() : "",
		}),
	);
	// details (not sent to the model) carry the plan, so the chat history can draw the card again
	const details = { planFilePath, title: planTitle, planExists: true, planContent: content, approved: answer.approved };
	if (!answer.approved) {
		const current = session.getPlanModeState?.();
		if (current?.enabled && current.planFilePath !== planFilePath) {
			session.setPlanModeState({ ...current, planFilePath });
			session.sessionManager?.appendModeChange?.("plan", { planFilePath });
		}
		// omp's plan mode does not let a turn end in plain text: without a note, ask what to change rather than
		// propose the same plan again
		const text = answer.note
			? `Plan not approved yet; plan mode stays on. The user's note: ${answer.note}. Update ${planFilePath} to match, then submit ${planTitle} with \`propose\` again.`
			: `Plan not approved yet; plan mode stays on. Ask the user what to change with \`ask\`, update ${planFilePath}, then submit ${planTitle} with \`propose\` again.`;
		return { content: [{ type: "text", text }], details };
	}
	session.setPlanReferencePath?.(planFilePath);
	session.setPlanProposalHandler?.(null);
	session.setPlanModeState(undefined);
	session.sessionManager?.appendModeChange?.("none", { approvedPlanFilePath: planFilePath });
	return {
		content: [{ type: "text", text: `Plan approved at ${planFilePath}. Plan mode exited; proceed with the implementation.` }],
		details,
	};
}

/**
 * An edited message: the session's leaf moves past the edited user entry (omp's navigateTree on a user message goes
 * to its parent, so the conversation continues from just before it; the old turn stays in the file as a branch).
 * A failure answers the prompt with an error and the new text is not sent.
 */
async function rewindPast(chat: Chat, id: string, entryId: string): Promise<boolean> {
	try {
		const entry = chat.session.sessionManager?.getEntry?.(entryId);
		if (entry?.type !== "message" || entry.message?.role !== "user") throw new Error(`no user message ${entryId} in this chat`);
		const result = await chat.session.navigateTree(entryId, { requireIdle: true });
		if (result?.cancelled) throw new Error("the rewind was cancelled");
		return true;
	} catch (error) {
		const message = `Could not edit the message: ${error instanceof Error ? error.message : String(error)}`;
		write({ type: "prompt_result", sid: chat.sid, id, status: "error", error: { message } });
		return false;
	}
}

async function runPrompt(chat: Chat, id: string, message: string) {
	setBusy(1);
	try {
		// omp writes a new chat's file only once a reply is complete; written now, a reload during the first reply
		// (or after a first reply that failed) still shows the question
		await chat.session.sessionManager?.ensureOnDisk?.()?.catch?.(() => {});
		await chat.session.prompt(message);
		await chat.session.waitForIdle();
		write({ type: "prompt_result", sid: chat.sid, id, status: "completed" });
	} catch (error) {
		write({
			type: "prompt_result",
			sid: chat.sid,
			id,
			status: "error",
			error: { message: error instanceof Error ? error.message : String(error) },
		});
	} finally {
		setBusy(-1);
	}
}

async function closeChat(sid: string) {
	const chat = chats.get(sid) ?? (await opening.get(sid));
	if (!chat || chat.closing) return;
	chat.closing = true;
	chats.delete(sid);
	chat.dialogs.rejectAll("chat closed");
	const done = (async () => {
		try {
			await chat.session.abort().catch(() => {});
			chat.unsubscribe();
			await chat.session.dispose();
		} catch (error) {
			process.stderr.write(`omp-host: closing ${sid}: ${error}\n`);
		}
	})();
	closing.set(sid, done);
	await done;
	if (closing.get(sid) === done) closing.delete(sid);
	write({ type: "closed", sid });
}

async function handle(factory: Factory, cmd: Json) {
	if (cmd.type === "prewarm") return prewarm(factory, cmd);
	const sid = typeof cmd.sid === "string" ? cmd.sid : "";
	if (!sid) return write({ type: "error", error: "sid is required", command: cmd.type });
	switch (cmd.type) {
		case "open": {
			if (chats.has(sid) || opening.has(sid)) {
				const chat = chats.get(sid) ?? (await opening.get(sid));
				if (chat) write({ type: "opened", sid, sessionId: chat.session.sessionId, sessionFile: chat.session.sessionFile, resumed: true });
				return;
			}
			const pending = (closing.get(sid) ?? Promise.resolve()).then(() => openChat(factory, cmd));
			opening.set(sid, pending);
			await pending.finally(() => opening.delete(sid));
			return;
		}
		case "prompt": {
			const chat = chats.get(sid) ?? (await opening.get(sid));
			const id = typeof cmd.id === "string" ? cmd.id : `p-${Date.now()}`;
			if (!chat) {
				write({ type: "prompt_result", sid, id, status: "error", error: { message: `chat ${sid} is not open` } });
				return;
			}
			const run = chat.queue.then(async () => {
				if (typeof cmd.editFrom === "string" && cmd.editFrom && !(await rewindPast(chat, id, cmd.editFrom))) return;
				if (typeof cmd.plan === "boolean") setPlanMode(chat, cmd.plan);
				return runPrompt(chat, id, String(cmd.message ?? ""));
			});
			chat.queue = run.catch(() => {});
			return;
		}
		case "abort": {
			const chat = chats.get(sid);
			await chat?.session.abort().catch(() => {});
			return;
		}
		case "set_thinking_level": {
			const chat = chats.get(sid);
			if (chat && THINKING_LEVELS.has(cmd.level)) chat.session.setThinkingLevel(cmd.level);
			return;
		}
		case "extension_ui_response": {
			const chat = chats.get(sid);
			const { sid: _sid, ...response } = cmd;
			chat?.dialogs.get(String(cmd.id))?.resolve(response as any);
			return;
		}
		case "set_ask_dialog": {
			// per chat, unlike rpc mode where it is per process
			const chat = chats.get(sid);
			if (chat) chat.ui.askDialogEnabled = cmd.enabled === true;
			return;
		}
		case "close":
			return closeChat(sid);
		default:
			write({ type: "error", sid, error: `unknown command ${cmd.type}` });
	}
}

/** Takes the place of omp's ACP server: same session factory, this protocol. */
async function serve(factory: Factory): Promise<void> {
	write({ type: "ready", pid: process.pid });
	const decoder = new TextDecoder();
	let buffer = "";
	for await (const chunk of process.stdin as any) {
		buffer += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
		let nl = buffer.indexOf("\n");
		while (nl >= 0) {
			const line = buffer.slice(0, nl).trim();
			buffer = buffer.slice(nl + 1);
			nl = buffer.indexOf("\n");
			if (!line) continue;
			let cmd: Json;
			try {
				cmd = JSON.parse(line);
			} catch {
				write({ type: "error", error: "malformed command line" });
				continue;
			}
			// commands of different chats are independent: none waits for another chat's prompt or open
			void handle(factory, cmd).catch((error) =>
				write({ type: "error", sid: cmd.sid, error: error instanceof Error ? error.message : String(error) }),
			);
		}
	}
	// stdin closed: the web UI's server went away. Flush every chat, then leave.
	dropSpare();
	await Promise.allSettled([...chats.keys()].map(closeChat));
	process.exit(0);
}

const rawArgs = process.argv.slice(2);
const parsed = parseArgs(rawArgs);
parsed.mode = "acp";
await runRootCommand(parsed, rawArgs, {
	runAcpMode: serve as any,
	// omp's ACP factory leaves MCP servers to the ACP client (`enableMCP: false`); here there is no such client, so
	// each chat loads the person's ~/.omp/agent/mcp.json servers as `omp --mode rpc` does
	createAgentSession: (async (options: any) => {
		if (options?.modelRegistry) sharedRegistry = options.modelRegistry;
		const result = await createAgentSession({ ...options, enableMCP: true });
		if (result?.session && result.mcpManager) mcpManagers.set(result.session, result.mcpManager);
		return result;
	}) as any,
});
