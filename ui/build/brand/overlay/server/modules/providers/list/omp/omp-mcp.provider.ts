import path from 'node:path';

import { getOmpAgentDir } from '@/modules/providers/list/omp/omp-paths.js';
import { McpProvider } from '@/modules/providers/shared/mcp/mcp.provider.js';
import type { McpScope, ProviderMcpServer, UpsertProviderMcpServerInput } from '@/shared/types.js';
import {
  AppError,
  readJsonConfig,
  readObjectRecord,
  readOptionalString,
  readStringArray,
  readStringRecord,
  writeJsonConfig,
} from '@/shared/utils.js';

/**
 * omp reads MCP servers from ~/.omp/agent/mcp.json (user) and <workspace>/.omp/mcp.json (project),
 * in the common `{ "mcpServers": { name: {...} } }` shape with an explicit `type`.
 */
export class OmpMcpProvider extends McpProvider {
  constructor() {
    super('omp', ['user', 'project'], ['stdio', 'http', 'sse']);
  }

  private getConfigPath(scope: McpScope, workspacePath: string): string {
    return scope === 'user'
      ? path.join(getOmpAgentDir(), 'mcp.json')
      : path.join(workspacePath, '.omp', 'mcp.json');
  }

  protected async readScopedServers(scope: McpScope, workspacePath: string): Promise<Record<string, unknown>> {
    const config = await readJsonConfig(this.getConfigPath(scope, workspacePath));
    return readObjectRecord(config.mcpServers) ?? {};
  }

  protected async writeScopedServers(
    scope: McpScope,
    workspacePath: string,
    servers: Record<string, unknown>,
  ): Promise<void> {
    const filePath = this.getConfigPath(scope, workspacePath);
    // Other top-level keys of the file are kept as they are.
    const config = await readJsonConfig(filePath);
    config.mcpServers = servers;
    await writeJsonConfig(filePath, config);
  }

  protected buildServerConfig(input: UpsertProviderMcpServerInput): Record<string, unknown> {
    if (input.transport === 'stdio') {
      if (!input.command?.trim()) {
        throw new AppError('command is required for stdio MCP servers.', {
          code: 'MCP_COMMAND_REQUIRED',
          statusCode: 400,
        });
      }

      return {
        type: 'stdio',
        command: input.command,
        args: input.args ?? [],
        env: input.env ?? {},
        ...(input.cwd ? { cwd: input.cwd } : {}),
      };
    }

    if (!input.url?.trim()) {
      throw new AppError(`url is required for ${input.transport} MCP servers.`, {
        code: 'MCP_URL_REQUIRED',
        statusCode: 400,
      });
    }

    return {
      type: input.transport,
      url: input.url,
      headers: input.headers ?? {},
    };
  }

  protected normalizeServerConfig(
    scope: McpScope,
    name: string,
    rawConfig: unknown,
  ): ProviderMcpServer | null {
    const config = readObjectRecord(rawConfig);
    if (!config) {
      return null;
    }

    const type = readOptionalString(config.type);
    if (typeof config.command === 'string' && (!type || type === 'stdio')) {
      return {
        provider: 'omp',
        name,
        scope,
        transport: 'stdio',
        command: config.command,
        args: readStringArray(config.args),
        env: readStringRecord(config.env),
        cwd: readOptionalString(config.cwd),
      };
    }

    if (typeof config.url === 'string') {
      return {
        provider: 'omp',
        name,
        scope,
        transport: type === 'sse' ? 'sse' : 'http',
        url: config.url,
        headers: readStringRecord(config.headers),
      };
    }

    return null;
  }
}
