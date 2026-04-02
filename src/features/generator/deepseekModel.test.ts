import { afterEach, beforeEach, vi } from 'vitest';

import type { RundownPromptBundle } from './buildRundownPrompts';
import { callDeepSeekModel } from './deepseekModel';

const promptBundle: RundownPromptBundle = {
  systemPrompt: 'system prompt',
  developerPrompt: 'developer prompt',
  userPrompt: 'user prompt',
};

describe('deepseekModel', () => {
  const originalApiKey = process.env.AI_API_KEY;
  const originalBaseUrl = process.env.AI_BASE_URL;
  const originalModel = process.env.AI_MODEL;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.AI_API_KEY;
    delete process.env.AI_BASE_URL;
    delete process.env.AI_MODEL;
  });

  afterEach(() => {
    process.env.AI_API_KEY = originalApiKey;
    process.env.AI_BASE_URL = originalBaseUrl;
    process.env.AI_MODEL = originalModel;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should skip request when api key is missing', async () => {
    const result = await callDeepSeekModel(promptBundle);

    expect(result).toEqual({
      kind: 'skipped',
      provider: 'deepseek',
      model: 'deepseek-chat',
      reason: 'no_api_key',
    });
  });

  it('should send deepseek compatible request when config exists', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_BASE_URL = 'https://api.deepseek.com';
    process.env.AI_MODEL = 'deepseek-chat';

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        choices: [
          {
            message: {
              content: '{"session_summary":{},"rundown_items":[]}',
            },
          },
        ],
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    );

    vi.stubGlobal('fetch', fetchMock);

    const result = await callDeepSeekModel(promptBundle);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.deepseek.com/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': 'Bearer test-key',
          'Content-Type': 'application/json',
        }),
      }),
    );

    const [, requestInit] = fetchMock.mock.calls[0]!;

    expect(JSON.parse(String(requestInit.body))).toMatchObject({
      model: 'deepseek-chat',
      response_format: {
        type: 'json_object',
      },
      messages: [
        {
          role: 'system',
          content: 'system prompt\n\ndeveloper prompt',
        },
        {
          role: 'user',
          content: 'user prompt',
        },
      ],
    });

    expect(result).toMatchObject({
      kind: 'success',
      provider: 'deepseek',
      model: 'deepseek-chat',
      rawText: '{"session_summary":{},"rundown_items":[]}',
    });
  });

  it('should classify upstream http errors', async () => {
    process.env.AI_API_KEY = 'test-key';

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'bad request' } }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    );

    vi.stubGlobal('fetch', fetchMock);

    const result = await callDeepSeekModel(promptBundle);

    expect(result).toMatchObject({
      kind: 'error',
      provider: 'deepseek',
      model: 'deepseek-chat',
      reason: 'http_error',
      status: 400,
    });
  });
});
