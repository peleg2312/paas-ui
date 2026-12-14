import fs from 'node:fs';
import path from 'node:path';

import { getOmpAgentDir } from '@/modules/providers/list/omp/omp-paths.js';
import { resolveOmpBinary } from '@/modules/providers/list/omp/omp-runtime.provider.js';
import type { IProviderAuth } from '@/shared/interfaces.js';
import type { CliVersionProbe, ProviderAuthStatus } from '@/shared/types.js';
import { probeCliVersion } from '@/shared/utils.js';

/**
 * omp has no account login: it talks to whatever endpoints ~/.omp/agent/models.yml names
 * (here a LiteLLM gateway). "Authenticated" therefore means a model config exists.
 */
export class OmpProviderAuth implements IProviderAuth {
  /** `omp --version` (the binary the chats run): installed only on a clean exit. */
  checkInstalled(): CliVersionProbe {
    const probe = probeCliVersion(resolveOmpBinary());
    return { ...probe, installed: probe.exitCode === 0 };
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
    const { installed, version: installedVersion } = this.checkInstalled();
    if (!installed) {
      return {
        installed,
        provider: 'omp',
        installedVersion,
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
        installedVersion,
        authenticated: false,
        email: null,
        method: null,
        error: 'omp has no model configured (~/.omp/agent/models.yml)',
      };
    }

    return {
      installed,
      provider: 'omp',
      installedVersion,
      authenticated: true,
      email: 'models.yml',
      method: 'models_file',
    };
  }
}
