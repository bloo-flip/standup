import { cosmiconfigSync } from 'cosmiconfig';

export interface AiConfigOptions {
  provider?: 'openai';
  model?: string;
  api_key_env?: string;
}

export interface HooksConfig {
  exec?: string;
  webhook?: string;
}

export interface StandupConfig {
  since?: string;
  format?: 'text' | 'json' | 'markdown';
  author?: string;
  exclude_branches?: string[];
  verbose?: boolean;
  quiet?: boolean;
  repos?: string[];
  ai?: AiConfigOptions;
  hooks?: HooksConfig;
}

const defaults: StandupConfig = {};

const explorer = cosmiconfigSync('standup', {
  searchPlaces: [
    '.standuprc',
    '.standuprc.json',
    '.standuprc.yaml',
    '.standuprc.yml',
    '.standup.config.json',
    'package.json',
  ],
});

export function loadConfig(cwd?: string): StandupConfig {
  try {
    const result = cwd ? explorer.search(cwd) : explorer.search();
    if (result && !result.isEmpty) {
      return { ...defaults, ...result.config };
    }
  } catch {
    // Config file malformed — fall back to defaults silently
  }
  return { ...defaults };
}

export function getConfigPath(cwd?: string): string | null {
  try {
    const result = cwd ? explorer.search(cwd) : explorer.search();
    if (result && !result.isEmpty) {
      return result.filepath;
    }
  } catch {
    // ignore
  }
  return null;
}
