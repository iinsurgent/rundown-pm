import { z } from 'zod';

const DEFAULT_AI_BASE_URL = 'https://api.deepseek.com';
const DEFAULT_AI_MODEL = 'deepseek-chat';

const GeneratorAIConfigSchema = z.object({
  apiKey: z.string().min(1),
  baseUrl: z.string().url(),
  model: z.string().min(1),
  appId: z.string().optional(),
}).strict();

export type GeneratorAIConfig = z.infer<typeof GeneratorAIConfigSchema>;

const normalizeEnvValue = (value: string | undefined) => value?.trim() || '';

export const getGeneratorAIConfig = (): GeneratorAIConfig | null => {
  const apiKey = normalizeEnvValue(process.env.AI_API_KEY);

  if (!apiKey) {
    return null;
  }

  const appId = normalizeEnvValue(process.env.AI_APP_ID);

  return GeneratorAIConfigSchema.parse({
    apiKey,
    baseUrl: normalizeEnvValue(process.env.AI_BASE_URL) || DEFAULT_AI_BASE_URL,
    model: normalizeEnvValue(process.env.AI_MODEL) || DEFAULT_AI_MODEL,
    appId: appId || undefined,
  });
};

export const getDefaultGeneratorAIConfig = () => ({
  provider: 'deepseek' as const,
  baseUrl: DEFAULT_AI_BASE_URL,
  model: DEFAULT_AI_MODEL,
});
