import { readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** Root of omp's agent state (models.yml, mcp.json, sessions/, skills/). */
export function getOmpAgentDir(): string {
  return path.join(os.homedir(), '.omp', 'agent');
}

/** omp keeps transcripts at sessions/<encoded-cwd>/<timestamp>_<sessionId>.jsonl. */
export function getOmpSessionsDir(): string {
  return path.join(getOmpAgentDir(), 'sessions');
}

/**
 * Returns the session id only if it is safe to use in a file name (omp mints lowercase UUIDs),
 * otherwise null.
 */
export function sanitizeOmpSessionId(sessionId: string | null | undefined): string | null {
  const value = (sessionId ?? '').trim().toLowerCase();
  if (!value || value.length > 128 || !/^[0-9a-z-]+$/.test(value)) {
    return null;
  }
  return value;
}

/**
 * Finds the transcript of one omp session: the newest `*_<id>.jsonl` under any project folder.
 */
export async function findOmpSessionFile(sessionId: string | null | undefined): Promise<string | null> {
  const safeId = sanitizeOmpSessionId(sessionId);
  if (!safeId) {
    return null;
  }

  const suffix = `_${safeId}.jsonl`;
  const root = getOmpSessionsDir();
  let projectDirs: import('node:fs').Dirent[];
  try {
    projectDirs = await readdir(root, { withFileTypes: true });
  } catch {
    return null;
  }

  const matches: string[] = [];
  for (const projectDir of projectDirs) {
    if (!projectDir.isDirectory()) {
      continue;
    }
    const dirPath = path.join(root, projectDir.name);
    try {
      for (const fileName of await readdir(dirPath)) {
        if (fileName.endsWith(suffix)) {
          matches.push(path.join(dirPath, fileName));
        }
      }
    } catch {
      // A project folder that vanished mid-scan is skipped.
    }
  }

  // File names start with an ISO-like timestamp, so the last one sorted is the newest.
  matches.sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
  return matches.at(-1) ?? null;
}
