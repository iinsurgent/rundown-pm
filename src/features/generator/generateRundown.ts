import type { GeneratorInput, GeneratorOutput } from './types';

export const generateRundown = async (input: GeneratorInput): Promise<GeneratorOutput> => {
  const response = await fetch('/api/generator/rundown', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => null);
    const message = errorPayload?.error || '生成 Rundown 失败，请稍后重试。';
    throw new Error(message);
  }

  return response.json() as Promise<GeneratorOutput>;
};
