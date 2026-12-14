import os from 'node:os';
import path from 'node:path';

import { getOmpAgentDir } from '@/modules/providers/list/omp/omp-paths.js';
import { SkillsProvider } from '@/modules/providers/shared/skills/skills.provider.js';
import type { ProviderSkillSource } from '@/shared/types.js';
import { addUniqueProviderSkillSource } from '@/shared/utils.js';

const OMP_PROJECT_SKILL_DIRS = [
  ['.omp', 'skills'],
  ['.claude', 'skills'],
  ['.agents', 'skills'],
];

/**
 * omp's own skill folders plus the Claude ones (the deployment points omp's
 * `skills.customDirectories` at Claude skills, so both engines share one library).
 */
export class OmpSkillsProvider extends SkillsProvider {
  constructor() {
    super('omp');
  }

  protected async getSkillSources(workspacePath: string): Promise<ProviderSkillSource[]> {
    const sources: ProviderSkillSource[] = [];
    const seenRootDirs = new Set<string>();

    for (const skillDir of OMP_PROJECT_SKILL_DIRS) {
      addUniqueProviderSkillSource(sources, seenRootDirs, {
        scope: 'project',
        rootDir: path.join(workspacePath, ...skillDir),
        commandPrefix: '/',
      });
    }

    for (const rootDir of [path.join(getOmpAgentDir(), 'skills'), path.join(os.homedir(), '.claude', 'skills')]) {
      addUniqueProviderSkillSource(sources, seenRootDirs, {
        scope: 'user',
        rootDir,
        commandPrefix: '/',
      });
    }

    return sources;
  }

  protected async getGlobalSkillSource(): Promise<ProviderSkillSource> {
    return {
      scope: 'user',
      rootDir: path.join(getOmpAgentDir(), 'skills'),
      commandPrefix: '/',
    };
  }
}
