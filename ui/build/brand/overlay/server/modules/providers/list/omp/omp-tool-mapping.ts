import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { AnyRecord } from '@/shared/types.js';
import { readObjectRecord, readOptionalString } from '@/shared/utils.js';

/**
 * omp's tools on the tools the chat UI already draws: `bash` as Claude's Bash command row, `edit`/`write` as the
 * Edit/Write diff cards, `todo` as the TodoWrite checklist, `task` as the subagent card, `read` as the Read row.
 * The live stream and history reload both go through here, so a chat looks the same before and after a reload.
 * `grep`/`glob` as the Grep/Glob search rows, and a bash line that only runs one MCP tool command (omp mounts MCP tools
 * as commands: `mcp__grafana_query_range -j '{"query":"..."}'`) as that MCP tool's own card, named
 * `mcp__<server>__<tool>` like Claude's, with its arguments laid out.
 * Anything else keeps omp's own name and arguments (the generic tool card).
 */

/**
 * The id of block `index` of the omp message that began at `timestamp` (ms), live and in the transcript alike.
 * omp keeps a message's start time in the session file, and its events carry the same value.
 */
export function ompPartId(timestamp: number, index: number | string): string {
  return `omp_${timestamp}_${index}`;
}

/** The arguments of omp's `edit` in replace mode; any other key means another edit mode. */
const REPLACE_EDIT_KEYS = new Set(['path', 'old_string', 'new_string', 'replace_all']);

type MappedTool = { toolName: string; toolInput: unknown };

type ClaudeTodo = { content: string; status: 'pending' | 'in_progress' | 'completed'; activeForm: string };

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** omp's todo phases (`details.phases`) as Claude's flat TodoWrite list; a dropped task reads as done, struck. */
export function ompPhasesToTodos(phases: unknown): ClaudeTodo[] | null {
  if (!Array.isArray(phases)) {
    return null;
  }
  const todos: ClaudeTodo[] = [];
  const multiplePhases = phases.length > 1;
  for (const rawPhase of phases) {
    const phase = readObjectRecord(rawPhase);
    const tasks = Array.isArray(phase?.tasks) ? phase.tasks : [];
    const phaseName = readString(phase?.name);
    for (const rawTask of tasks) {
      const task = readObjectRecord(rawTask);
      const content = readString(task?.content);
      if (!content) {
        continue;
      }
      const status = task?.status === 'in_progress' || task?.status === 'completed'
        ? task.status
        : task?.status === 'abandoned' ? 'completed' : 'pending';
      const label = task?.status === 'abandoned' ? `${content} (dropped)` : content;
      todos.push({
        content: multiplePhases && phaseName ? `${phaseName}: ${label}` : label,
        status,
        activeForm: label,
      });
    }
  }
  return todos;
}

/** A todo call's arguments before omp has run it: an `init` already names the list, other ops only change it. */
function todoInputFromArgs(args: AnyRecord): { todos: ClaudeTodo[] } {
  if (args.op !== 'init') {
    // Until the result brings the whole list (or when a transport drops result details), the tasks this call names
    const named = Array.isArray(args.task) ? args.task : typeof args.task === 'string' ? [args.task] : Array.isArray(args.items) ? args.items : [];
    const status = args.op === 'start' ? 'in_progress' : args.op === 'done' || args.op === 'drop' || args.op === 'rm' ? 'completed' : 'pending';
    return {
      todos: named
        .filter((item: unknown): item is string => typeof item === 'string' && item.length > 0)
        .map((content: string) => ({ content, status, activeForm: content })),
    };
  }
  const phases = Array.isArray(args.list)
    ? args.list.map((phase: unknown) => {
        const record = readObjectRecord(phase);
        return {
          name: readString(record?.phase),
          tasks: (Array.isArray(record?.items) ? record.items : []).map((item: unknown) => ({ content: item, status: 'pending' })),
        };
      })
    : [{ name: undefined, tasks: (Array.isArray(args.items) ? args.items : []).map((item: unknown) => ({ content: item, status: 'pending' })) }];
  const todos = ompPhasesToTodos(phases) ?? [];
  // omp starts the first open task itself
  const first = todos.find((todo) => todo.status === 'pending');
  if (first) {
    first.status = 'in_progress';
  }
  return { todos };
}

/** A `task` call as the subagent card: one card per call, naming the agents it starts. */
function taskInputFromArgs(args: AnyRecord): AnyRecord {
  const tasks = Array.isArray(args.tasks) ? args.tasks.map((t: unknown) => readObjectRecord(t) ?? {}) : [];
  const names = tasks.map((t: AnyRecord) => readString(t.name) || readString(t.agent) || 'task').join(', ');
  const prompt = tasks
    .map((t: AnyRecord) => {
      const title = readString(t.name) ? `**${t.name}**` : '**Task**';
      return `${title}\n\n${readString(t.task) ?? ''}`.trim();
    })
    .join('\n\n---\n\n');
  const context = readString(args.context);
  return {
    description: names || 'Subagents',
    subagent_type: tasks.length > 1 ? `${tasks.length} agents` : (readString(tasks[0]?.agent) || 'task'),
    prompt: context ? `${prompt}\n\n---\n\n**Context**\n\n${context}` : prompt,
  };
}

// --- MCP tool commands -----------------------------------------------------------------------------------------------
/** omp's name part for a server (mcp/tool-bridge.ts sanitizeMCPToolNamePart): lower case, other runs as one "_". */
function ompNamePart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
}

let serverCache: { at: number; names: string[] } | null = null;
/** MCP server names omp knows: ~/.omp/agent/mcp.json and the .mcp.json of the plugins omp installed (brains), longest
 * first; read again after a minute. Exported for tests (reset with `null`). */
export function ompMcpServers(reset?: null): string[] {
  if (reset === null) { serverCache = null; return []; }
  if (serverCache && Date.now() - serverCache.at < 60_000) return serverCache.names;
  const names = new Set<string>();
  const readJson = (p: string): AnyRecord | null => { try { return readObjectRecord(JSON.parse(fs.readFileSync(p, 'utf8'))); } catch { return null; } };
  const addFrom = (cfg: AnyRecord | null) => { for (const n of Object.keys(readObjectRecord(cfg?.mcpServers) ?? {})) names.add(ompNamePart(n)); };
  const home = os.homedir();
  addFrom(readJson(path.join(home, '.omp', 'agent', 'mcp.json')));
  const installed = readObjectRecord(readJson(path.join(home, '.omp', 'plugins', 'installed_plugins.json'))?.plugins) ?? {};
  for (const entry of Object.values(installed)) {
    for (const rec of Array.isArray(entry) ? entry : [entry]) {
      const dir = readOptionalString(readObjectRecord(rec)?.installPath);
      if (dir) addFrom(readJson(path.join(dir, '.mcp.json')));
    }
  }
  serverCache = { at: Date.now(), names: [...names].filter(Boolean).sort((a, b) => b.length - a.length) };
  return serverCache.names;
}

/** Shell words of one simple command line ('' and "" quotes, backslash escapes); null for anything more (a pipe, `;`,
 * `&&`, a redirect, a second line, a subshell), so only a line that runs one command becomes an MCP card. */
export function shellWords(line: string): string[] | null {
  const words: string[] = [];
  let cur = '';
  let has = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'") {
      const j = line.indexOf("'", i + 1);
      if (j < 0) return null;
      cur += line.slice(i + 1, j); i = j; has = true;
    } else if (c === '"') {
      let j = i + 1;
      for (; j < line.length && line[j] !== '"'; j++) {
        if (line[j] === '\\' && j + 1 < line.length) { cur += line[++j]; continue; }
        if (line[j] === '$' || line[j] === '`') return null;
        cur += line[j];
      }
      if (j >= line.length) return null;
      i = j; has = true;
    } else if (c === '\\' && i + 1 < line.length) {
      cur += line[++i]; has = true;
    } else if (/\s/.test(c)) {
      if (c === '\n') return null;
      if (has) { words.push(cur); cur = ''; has = false; }
    } else if ('|;&<>()`$'.includes(c)) {
      return null;
    } else {
      cur += c; has = true;
    }
  }
  if (has) words.push(cur);
  return words;
}

const MCP_COMMAND = /^mcp__[a-z0-9_]+$/;
const parseValue = (v: string): unknown => { try { return JSON.parse(v); } catch { return v; } };

/** A bash line that runs one mounted MCP tool: the tool as `mcp__<server>__<tool>` and its arguments (from `-j` /
 * `--json` JSON and `--name value` flags); null for anything else (also `--help`). Exported for tests. */
export function mcpCommandCall(command: string): MappedTool | null {
  const words = shellWords(command.trim());
  if (!words || !words.length || !MCP_COMMAND.test(words[0])) return null;
  const args: AnyRecord = {};
  for (let i = 1; i < words.length; i++) {
    const w = words[i];
    if (w === '-h' || w === '--help') return null;
    if (w === '-j' || w === '--json' || w.startsWith('--json=')) {
      const raw = w.startsWith('--json=') ? w.slice(7) : words[++i];
      const obj = readObjectRecord(parseValue(raw ?? ''));
      if (!obj) return null;
      Object.assign(args, obj);
    } else if (w.startsWith('--') && w.length > 2) {
      const eq = w.indexOf('=');
      if (eq > 2) args[w.slice(2, eq)] = parseValue(w.slice(eq + 1));
      else if (i + 1 < words.length && !words[i + 1].startsWith('--')) args[w.slice(2)] = parseValue(words[++i]);
      else args[w.slice(2)] = true;
    } else {
      return null;                                     // a positional word: not a call this card can show faithfully
    }
  }
  const rest = words[0].slice('mcp__'.length);
  const server = ompMcpServers().find((n) => rest.startsWith(`${n}_`) && rest.length > n.length + 1);
  const toolName = server ? `mcp__${server}__${rest.slice(server.length + 1)}` : `mcp__mcp__${rest}`;
  return { toolName, toolInput: args };
}

/** `propose <slug>` (omp's plan submit, as a bash command or a tool): the plan card, filled in once omp asks. */
const PROPOSE_COMMAND = /^\s*propose\s+(?:--title[= ])?["']?([A-Za-z0-9_-]+)["']?\s*$/;

export function ompPlanCard(slug: string, plan = ''): MappedTool {
  const name = slug.replace(/-plan$/, '');
  return { toolName: 'ExitPlanMode', toolInput: { plan, planFile: `local://${name}-plan.md` } };
}

/** The plan file a card names, as a file name in the session's `local` folder (null when it names none). */
export function ompPlanFileName(toolInput: unknown): string | null {
  const planFile = readString(readObjectRecord(toolInput)?.planFile);
  const name = planFile?.startsWith('local://') ? planFile.slice('local://'.length) : '';
  return /^[A-Za-z0-9_-]+\.md$/.test(name) ? name : null;
}

/** One omp tool call (its name and arguments, possibly still partial) as the UI's tool. */
export function mapOmpToolCall(name: string | undefined, rawArgs: unknown): MappedTool {
  const toolName = name || 'Tool';
  const args = readObjectRecord(rawArgs) ?? {};
  switch (toolName) {
    case 'propose':
      return ompPlanCard(readString(args.title) ?? '');
    case 'bash': {
      const command = readString(args.command) ?? '';
      const proposed = PROPOSE_COMMAND.exec(command);
      if (proposed) {
        return ompPlanCard(proposed[1]);
      }
      return mcpCommandCall(command) ?? { toolName: 'Bash', toolInput: { command } };
    }
    case 'grep':
      return { toolName: 'Grep', toolInput: { pattern: readString(args.pattern) ?? '', ...(readString(args.path) ? { path: args.path } : {}) } };
    case 'glob':
      return { toolName: 'Glob', toolInput: { pattern: readString(args.pattern) ?? '', ...(readString(args.path) ? { path: args.path } : {}) } };
    case 'read':
      return { toolName: 'Read', toolInput: { file_path: readString(args.path) ?? '' } };
    case 'edit':
      // replace mode (old_string/new_string), also before its arguments arrive; omp's other edit modes keep
      // the generic card
      if (Object.keys(args).every((key) => REPLACE_EDIT_KEYS.has(key))) {
        return {
          toolName: 'Edit',
          toolInput: {
            file_path: readString(args.path) ?? '',
            old_string: readString(args.old_string) ?? '',
            new_string: readString(args.new_string) ?? '',
            ...(args.replace_all === true ? { replace_all: true } : {}),
          },
        };
      }
      return { toolName, toolInput: args };
    case 'write':
      return { toolName: 'Write', toolInput: { file_path: readString(args.path) ?? '', content: readString(args.content) ?? '' } };
    case 'todo':
      return { toolName: 'TodoWrite', toolInput: todoInputFromArgs(args) };
    case 'task':
      return { toolName: 'Task', toolInput: taskInputFromArgs(args) };
    default:
      return { toolName, toolInput: args };
  }
}

/**
 * What a finished call adds to its card: the checklist omp keeps (a todo call's arguments say only what changed),
 * and the absolute path of an edited or written file. Null when the card stays as it is.
 */
export function refineOmpToolInput(name: string | undefined, toolInput: unknown, result: unknown): unknown | null {
  const details = readObjectRecord(readObjectRecord(result)?.details);
  if (!details) {
    return null;
  }
  const input = readObjectRecord(toolInput) ?? {};
  // omp-host's plan answer keeps the plan it showed (details are not sent to the model)
  if (readString(details.planContent) && (name === 'propose' || name === 'bash') && 'planFile' in input) {
    return { ...input, plan: details.planContent };
  }
  if (name === 'todo') {
    const todos = ompPhasesToTodos(details.phases);
    return todos ? { todos } : null;
  }
  if (name === 'edit' && typeof input.old_string === 'string') {
    const absolute = readString(details.path);
    return absolute && absolute !== input.file_path ? { ...input, file_path: absolute } : null;
  }
  if (name === 'write') {
    const absolute = readString(details.resolvedPath);
    return absolute && absolute !== input.file_path ? { ...input, file_path: absolute } : null;
  }
  return null;
}

/** Joins the text parts of an omp content array (or returns a plain string as is). */
export function readOmpContentText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part) => {
      const record = readObjectRecord(part);
      return record?.type === 'text' && typeof record.text === 'string' ? record.text : '';
    })
    .filter(Boolean)
    .join('\n');
}

/** A subagent's line in a running `task` call's progress. */
function formatAgentProgress(entry: AnyRecord): string {
  const id = readString(entry.id) || readString(entry.agent) || 'agent';
  const status = readString(entry.status) || 'running';
  const tools = Number(entry.toolCount) || 0;
  const tokens = Number(entry.tokens) || 0;
  const recent = Array.isArray(entry.recentTools)
    ? entry.recentTools.map((tool: unknown) => readString(readObjectRecord(tool)?.name) ?? readString(tool)).filter(Boolean).slice(-3)
    : [];
  const parts = [`${id}: ${status}`];
  if (tools) parts.push(`${tools} tool call${tools === 1 ? '' : 's'}`);
  if (tokens) parts.push(`${tokens.toLocaleString('en-US')} tokens`);
  if (recent.length) parts.push(`last: ${recent.join(', ')}`);
  return `- ${parts.join(' · ')}`;
}

/**
 * The live output of a running call, from omp's `partialResult`: a command's output so far, or where each
 * subagent of a `task` call stands. Null for tools whose progress text says nothing useful.
 */
export function readOmpPartialOutput(name: string | undefined, partialResult: unknown): string | null {
  const partial = readObjectRecord(partialResult);
  if (!partial) {
    return null;
  }
  if (name === 'task') {
    const progress = readObjectRecord(partial.details)?.progress;
    if (Array.isArray(progress) && progress.length > 0) {
      return progress.map((entry) => formatAgentProgress(readObjectRecord(entry) ?? {})).join('\n');
    }
    return readOmpContentText(partial.content) || null;
  }
  if (name === 'bash' || name === 'eval' || name === 'ssh') {
    return readOmpContentText(partial.content);
  }
  return null;
}

/**
 * Best-effort parse of a tool call's arguments while the model is still writing them, so a card can show a
 * command or a diff as it grows. Closes open strings, arrays and objects; null when nothing parses yet.
 */
export function parsePartialJson(text: string): AnyRecord | null {
  if (!text.trim()) {
    return null;
  }
  try {
    return readObjectRecord(JSON.parse(text));
  } catch {
    // still being written
  }
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (const char of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') stack.push('}');
    else if (char === '[') stack.push(']');
    else if (char === '}' || char === ']') stack.pop();
  }
  let body = text;
  if (escaped) body = body.slice(0, -1);
  // a cut \uXXXX escape cannot be closed
  body = body.replace(/\\u[0-9a-fA-F]{0,3}$/, '');
  if (inString) body += '"';
  const closers = stack.reverse().join('');
  const attempts = [
    body + closers,
    // a key without its value yet: `{"a":"x","b` or `{"a":"x","b":`
    body.replace(/,\s*"[^"]*"\s*:?\s*$/, '') + closers,
    body.replace(/,\s*$/, '') + closers,
    body.replace(/:\s*$/, ':null') + closers,
  ];
  for (const attempt of attempts) {
    try {
      const parsed = readObjectRecord(JSON.parse(attempt));
      if (parsed) return parsed;
    } catch {
      // try the next repair
    }
  }
  return null;
}

/** The omp tool name a tool-approval dialog is about (`Allow tool: bash\n...`). */
export function readApprovalToolName(title: unknown): string | undefined {
  const match = /^Allow tool:\s*([\w.-]+)/.exec(readOptionalString(title) ?? '');
  return match?.[1];
}
