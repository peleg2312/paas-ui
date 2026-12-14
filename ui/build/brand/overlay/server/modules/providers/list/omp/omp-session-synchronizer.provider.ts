import { readFile } from 'node:fs/promises';

import { getOmpSessionsDir, sanitizeOmpSessionId } from '@/modules/providers/list/omp/omp-paths.js';
import {
  parseOmpSessionContent,
  readFirstOmpUserText,
} from '@/modules/providers/list/omp/omp-sessions.provider.js';
import { sessionsDb } from '@/modules/database/index.js';
import type { IProviderSessionSynchronizer } from '@/shared/interfaces.js';
import {
  findFilesRecursivelyCreatedAfter,
  normalizeSessionName,
  readFileTimestamps,
  readOptionalString,
} from '@/shared/utils.js';

type ParsedSession = {
  sessionId: string;
  projectPath: string;
  sessionName: string;
};

/**
 * Indexes omp transcripts (~/.omp/agent/sessions/<cwd>/<time>_<id>.jsonl) into sessionsDb.
 * Subagent sessions (forked by the `task` tool) are left out; they belong to their parent.
 */
export class OmpSessionSynchronizer implements IProviderSessionSynchronizer {
  private readonly provider = 'omp' as const;

  async synchronize(since?: Date): Promise<number> {
    const files = await findFilesRecursivelyCreatedAfter(getOmpSessionsDir(), '.jsonl', since ?? null);
    let processed = 0;
    for (const filePath of files) {
      if (await this.upsertFile(filePath)) {
        processed += 1;
      }
    }
    return processed;
  }

  async synchronizeFile(filePath: string): Promise<string | null> {
    if (!filePath.endsWith('.jsonl')) {
      return null;
    }
    return this.upsertFile(filePath);
  }

  private async upsertFile(filePath: string): Promise<string | null> {
    const parsed = await this.processSessionFile(filePath);
    if (!parsed) {
      return null;
    }
    const timestamps = await readFileTimestamps(filePath);
    return sessionsDb.createSession(
      parsed.sessionId,
      this.provider,
      parsed.projectPath,
      parsed.sessionName,
      timestamps.createdAt,
      timestamps.updatedAt,
      filePath,
    );
  }

  private async processSessionFile(filePath: string): Promise<ParsedSession | null> {
    let content: string;
    try {
      content = await readFile(filePath, 'utf8');
    } catch {
      return null;
    }

    const { title, header, entries } = parseOmpSessionContent(content);
    if (!header || readOptionalString(header.forkTrigger) === 'task') {
      return null;
    }

    const sessionId = sanitizeOmpSessionId(readOptionalString(header.id));
    const projectPath = readOptionalString(header.cwd);
    if (!sessionId || !projectPath) {
      return null;
    }

    return {
      sessionId,
      projectPath,
      sessionName: normalizeSessionName(title || readFirstOmpUserText(entries).split('\n')[0], 'Untitled omp Session'),
    };
  }
}
