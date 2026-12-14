import fs from 'node:fs';
import path from 'node:path';

import spawn from 'cross-spawn';

import { getOmpAgentDir } from '@/modules/providers/list/omp/omp-paths.js';
import { resolveOmpBinary } from '@/modules/providers/list/omp/omp-runtime.provider.js';
import type { IProviderAuth } from '@/shared/interfaces.js';
import type { ProviderAuthStatus } from '@/shared/types.js';

/**
 * omp has no account login: it talks to whatever endpoints ~/.omp/agent/models.yml names
 * (here a LiteLLM gateway). "Authenticated" therefore means a model config exists.
 */
export class OmpProviderAuth implements IProviderAuth {
  private checkInstalled(): boolean {
    try {
      const result = spawn.sync(resolveOmpBinary(), ['--version'], { stdio: 'ignore', timeout: 5000 });
      return !result.error && result.status === 0;
    } catch {
      return false;
    }
  }

  private hasModelsFile(): boolean {
    try {
      const stat = fs.statSync(path.join(getOmpAgentDir(), 'models.yml'));
      return stat.isFile() && stat.size > 0;
    } catch {
      return false;
    }
  }

  async getStatus(): Promise<ProviderAuthStatus> {
    const installed = this.checkInstalled();
    if (!installed) {
      return {
        installed,
        provider: 'omp',
        authenticated: false,
        email: null,
        method: null,
        error: 'omp CLI is not installed',
      };
    }

    if (!this.hasModelsFile()) {
      return {
        installed,
        provider: 'omp',
        authenticated: false,
        email: null,
        method: null,
        error: 'omp has no model configured (~/.omp/agent/models.yml)',
      };
    }

    return {
      installed,
      provider: 'omp',
      authenticated: true,
      email: 'models.yml',
      method: 'models_file',
    };
  }
}
