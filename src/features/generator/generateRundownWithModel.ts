import { buildRundownPrompts } from './buildRundownPrompts';
import { callDeepSeekModel } from './deepseekModel';
import type { GeneratorInput } from './types';

export type ModelGenerationResult =
  | {
    kind: 'success';
    provider: 'deepseek';
    model: string;
    parsedOutput: unknown;
    rawText: string;
    rawResponse: unknown;
  }
  | {
    kind: 'skipped';
    provider: 'deepseek';
    model: string;
    reason: 'no_api_key';
  }
  | {
    kind: 'error';
    provider: 'deepseek';
    model: string;
    reason: 'timeout' | 'http_error' | 'empty_response' | 'fetch_failed' | 'parse_failed';
    error: string;
    status?: number;
    rawResponse?: unknown;
    rawText?: string;
  };

const parseJsonText = (rawText: string) => {
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    return null;
  }
};

export const generateRundownWithModel = async (
  input: GeneratorInput,
): Promise<ModelGenerationResult> => {
  const promptBundle = buildRundownPrompts(input);
  const result = await callDeepSeekModel(promptBundle);

  if (result.kind === 'skipped') {
    return result;
  }

  if (result.kind === 'error') {
    return result;
  }

  const parsedOutput = parseJsonText(result.rawText);

  if (!parsedOutput) {
    return {
      kind: 'error',
      provider: result.provider,
      model: result.model,
      reason: 'parse_failed',
      error: '模型返回的内容不是合法 JSON',
      rawText: result.rawText,
      rawResponse: result.rawResponse,
    };
  }

  return {
    kind: 'success',
    provider: result.provider,
    model: result.model,
    parsedOutput,
    rawText: result.rawText,
    rawResponse: result.rawResponse,
  };
};
