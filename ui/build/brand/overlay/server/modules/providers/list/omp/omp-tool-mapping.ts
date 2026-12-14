import type { AnyRecord } from '@/shared/types.js';
import { readObjectRecord, readOptionalString } from '@/shared/utils.js';

/**
 * omp's tools on the tools the chat UI already draws: `bash` as Claude's Bash command row, `edit`/`write` as the
 * Edit/Write diff cards, `todo` as the TodoWrite checklist, `task` as the subagent card, `read` as the Read row.
 * The live stream and history reload both go through here, so a chat looks the same before and after a reload.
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

/** One omp tool call (its name and arguments, possibly still partial) as the UI's tool. */
export function mapOmpToolCall(name: string | undefined, rawArgs: unknown): MappedTool {
  const toolName = name || 'Tool';
  const args = readObjectRecord(rawArgs) ?? {};
  switch (toolName) {
    case 'bash':
      return { toolName: 'Bash', toolInput: { command: readString(args.command) ?? '' } };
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
