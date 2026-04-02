import { getDefaultGeneratorAIConfig, getGeneratorAIConfig } from './aiConfig';
import type { RundownPromptBundle } from './buildRundownPrompts';

type DeepSeekMessage = {
  role: 'system' | 'user';
  content: string;
};

type DeepSeekResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

export type DeepSeekProvider = 'deepseek';
export type DeepSeekSkippedReason = 'no_api_key';
export type DeepSeekErrorReason = 'timeout' | 'http_error' | 'empty_response' | 'fetch_failed';

export type DeepSeekCallResult =
  | {
    kind: 'success';
    provider: DeepSeekProvider;
    model: string;
    rawText: string;
    rawResponse: unknown;
  }
  | {
    kind: 'skipped';
    provider: DeepSeekProvider;
    model: string;
    reason: DeepSeekSkippedReason;
  }
  | {
    kind: 'error';
    provider: DeepSeekProvider;
    model: string;
    reason: DeepSeekErrorReason;
    error: string;
    status?: number;
    rawResponse?: unknown;
  };

const REQUEST_TIMEOUT_MS = 30_000;

const buildDeepSeekMessages = (promptBundle: RundownPromptBundle): DeepSeekMessage[] => [
  {
    role: 'system',
    content: `${promptBundle.systemPrompt}\n\n${promptBundle.developerPrompt}`,
  },
  {
    role: 'user',
    content: promptBundle.userPrompt,
  },
];

const normalizeBaseUrl = (baseUrl: string) => baseUrl.replace(/\/+$/, '');

export const callDeepSeekModel = async (
  promptBundle: RundownPromptBundle,
): Promise<DeepSeekCallResult> => {
  const defaultConfig = getDefaultGeneratorAIConfig();
  const config = getGeneratorAIConfig();
  const model = config?.model || defaultConfig.model;

  if (!config) {
    return {
      kind: 'skipped',
      provider: 'deepseek',
      model,
      reason: 'no_api_key',
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${normalizeBaseUrl(config.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
        ...(config.appId ? { appid: config.appId } : {}),
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        messages: buildDeepSeekMessages(promptBundle),
        temperature: 0.3,
        response_format: {
          type: 'json_object',
        },
      }),
    });

    const rawResponse = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        kind: 'error',
        provider: 'deepseek',
        model,
        reason: 'http_error',
        error: 'DeepSeek 请求失败',
        status: response.status,
        rawResponse,
      };
    }

    const content = (rawResponse as DeepSeekResponse | null)?.choices?.[0]?.message?.content?.trim();

    if (!content) {
      return {
        kind: 'error',
        provider: 'deepseek',
        model,
        reason: 'empty_response',
        error: 'DeepSeek 返回内容为空',
        status: response.status,
        rawResponse,
      };
    }

    return {
      kind: 'success',
      provider: 'deepseek',
      model,
      rawText: content,
      rawResponse,
    };
  } catch (error) {
    const isAbortError = error instanceof Error && error.name === 'AbortError';

    return {
      kind: 'error',
      provider: 'deepseek',
      model,
      reason: isAbortError ? 'timeout' : 'fetch_failed',
      error: isAbortError ? 'DeepSeek 请求超时' : 'DeepSeek 请求异常',
    };
  } finally {
    clearTimeout(timeoutId);
  }
};
