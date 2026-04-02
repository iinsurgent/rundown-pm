import { NextResponse } from 'next/server';
import type { z } from 'zod';

import { buildLocalRundown } from '@/features/generator/buildLocalRundown';
import { generateRundownWithModel } from '@/features/generator/generateRundownWithModel';
import {
  type GeneratorInput,
  GeneratorInputSchema,
  type GeneratorOutput,
  GeneratorOutputSchema,
  INFO_STATUS_VALUES,
  LIVE_PLATFORM_OPTIONS,
  LIVE_TYPE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
  type RundownItem,
  type SessionSummary,
} from '@/features/generator/types';

type GenerationStatus = 'model_success' | 'model_skipped' | 'model_error' | 'fallback_local';
type GenerationSource = 'model' | 'fallback_local';
type GenerationReason =
  | 'none'
  | 'no_api_key'
  | 'timeout'
  | 'http_error'
  | 'empty_response'
  | 'fetch_failed'
  | 'parse_failed'
  | 'output_invalid';

type GenerationObservation = {
  status: GenerationStatus;
  source: GenerationSource;
  reason: GenerationReason;
  model?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const normalizeText = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

const parseInteger = (value: unknown, fallback = 0) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value);
  }

  if (typeof value === 'string') {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return Math.round(parsed);
    }
  }

  return fallback;
};

const uniqueStrings = (items: string[]) => {
  const seen = new Set<string>();

  return items.filter((item) => {
    if (seen.has(item)) {
      return false;
    }

    seen.add(item);
    return true;
  });
};

const sanitizeStringList = (value: unknown) => {
  const source = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split('\n')
      : [];

  return uniqueStrings(
    source
      .map(item => normalizeText(item))
      .filter(Boolean),
  );
};

const sanitizeParticipants = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();

  return value.flatMap((item) => {
    if (!isRecord(item)) {
      return [];
    }

    const name = normalizeText(item.name);
    const role = normalizeText(item.role);
    const notes = normalizeText(item.notes);

    if (!name) {
      return [];
    }

    const dedupeKey = `${name}::${role}`;
    if (seen.has(dedupeKey)) {
      return [];
    }

    seen.add(dedupeKey);

    return [{
      name,
      role,
      notes,
    }];
  });
};

const sanitizeFeaturedProducts = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();

  return value
    .flatMap((item, index) => {
      if (!isRecord(item)) {
        return [];
      }

      const product_name = normalizeText(item.product_name);
      const product_role = normalizeText(item.product_role);
      const priority = Math.max(1, parseInteger(item.priority, index + 1));
      const key_selling_points = sanitizeStringList(item.key_selling_points);
      const offer_info = normalizeText(item.offer_info);

      if (!product_name) {
        return [];
      }

      const dedupeKey = `${product_name}::${product_role}`;
      if (seen.has(dedupeKey)) {
        return [];
      }

      seen.add(dedupeKey);

      return [{
        product_name,
        product_role,
        priority,
        key_selling_points,
        offer_info,
      }];
    })
    .sort((a, b) => a.priority - b.priority || a.product_name.localeCompare(b.product_name, 'zh-Hans-CN'));
};

const sanitizeGeneratorInputPayload = (payload: unknown) => {
  const body = isRecord(payload) ? payload : {};

  return {
    session_title: normalizeText(body.session_title),
    live_type: normalizeText(body.live_type),
    live_platform: normalizeText(body.live_platform),
    duration_minutes: parseInteger(body.duration_minutes, 0),
    primary_goal: normalizeText(body.primary_goal),
    participants: sanitizeParticipants(body.participants),
    featured_products: sanitizeFeaturedProducts(body.featured_products),
    target_audience: normalizeText(body.target_audience),
    promotion_mechanisms: sanitizeStringList(body.promotion_mechanisms),
    must_cover_points: sanitizeStringList(body.must_cover_points),
    style_tone: normalizeText(body.style_tone),
    constraints: sanitizeStringList(body.constraints),
    additional_notes: normalizeText(body.additional_notes),
  };
};

const formatSchemaError = (error: z.ZodError) => ({
  field_errors: error.flatten().fieldErrors,
  issues: error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  })),
});

const isEnumValue = <T extends readonly string[]>(value: string, options: T): value is T[number] =>
  options.includes(value as T[number]);

const repairSessionSummary = (
  value: unknown,
  input: GeneratorInput,
): SessionSummary | null => {
  if (!isRecord(value)) {
    return null;
  }

  const liveType = normalizeText(value.live_type);
  const livePlatform = normalizeText(value.live_platform);
  const primaryGoal = normalizeText(value.primary_goal);

  return {
    summary_title:
      normalizeText(value.summary_title)
      || `${input.session_title} · ${input.live_platform}${input.live_type} Rundown 摘要`,
    live_type: isEnumValue(liveType, LIVE_TYPE_OPTIONS) ? liveType : input.live_type,
    live_platform: isEnumValue(livePlatform, LIVE_PLATFORM_OPTIONS) ? livePlatform : input.live_platform,
    total_duration_minutes: Math.max(1, parseInteger(value.total_duration_minutes, input.duration_minutes)),
    primary_goal: isEnumValue(primaryGoal, PRIMARY_GOAL_OPTIONS) ? primaryGoal : input.primary_goal,
    overall_strategy: normalizeText(value.overall_strategy) || '整体策略待补充',
    rhythm_overview: normalizeText(value.rhythm_overview) || '节奏概览待补充',
    key_product_order: sanitizeStringList(value.key_product_order),
    key_interaction_points: sanitizeStringList(value.key_interaction_points),
    pending_items: sanitizeStringList(value.pending_items),
  };
};

const repairRundownItem = (
  value: unknown,
  index: number,
): RundownItem | null => {
  if (!isRecord(value)) {
    return null;
  }

  const segment_name = normalizeText(value.segment_name);
  const segment_goal = normalizeText(value.segment_goal);
  const owner = normalizeText(value.owner);
  const script_direction = normalizeText(value.script_direction);

  if (!segment_name || !segment_goal || !owner || !script_direction) {
    return null;
  }

  const infoStatus = normalizeText(value.info_status);

  return {
    row_no: index + 1,
    start_time: normalizeText(value.start_time) || '待确认',
    end_time: normalizeText(value.end_time) || '待确认',
    duration_minutes: Math.max(0, parseInteger(value.duration_minutes, 0)),
    segment_name,
    segment_goal,
    owner,
    script_direction,
    related_products: sanitizeStringList(value.related_products),
    selling_points: sanitizeStringList(value.selling_points),
    interaction_nodes: sanitizeStringList(value.interaction_nodes),
    conversion_action: normalizeText(value.conversion_action) || '转化动作待确认',
    operation_notes: sanitizeStringList(value.operation_notes),
    remark: normalizeText(value.remark),
    info_status: isEnumValue(infoStatus, INFO_STATUS_VALUES) ? infoStatus : 'AI建议',
  };
};

const repairGeneratorOutputPayload = (
  payload: unknown,
  input: GeneratorInput,
): GeneratorOutput | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const session_summary = repairSessionSummary(payload.session_summary, input);
  const rundown_items = Array.isArray(payload.rundown_items)
    ? payload.rundown_items
      .map((item, index) => repairRundownItem(item, index))
      .filter((item): item is RundownItem => item !== null)
    : [];

  if (!session_summary || !rundown_items.length) {
    return null;
  }

  const candidate = {
    session_summary,
    rundown_items,
  };

  const parsed = GeneratorOutputSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
};

const buildObservedHeaders = (observation: GenerationObservation) => {
  const headers = new Headers();

  headers.set('x-rundown-generation-status', observation.status);
  headers.set('x-rundown-generation-source', observation.source);
  headers.set('x-rundown-generation-reason', observation.reason);

  if (observation.model) {
    headers.set('x-rundown-generation-model', observation.model);
  }

  return headers;
};

const logGenerationObservation = (
  observation: GenerationObservation,
  httpStatus: number,
) => {
  void observation;
  void httpStatus;
};

const respondWithObservedJson = (
  payload: unknown,
  httpStatus: number,
  observation: GenerationObservation,
) => {
  logGenerationObservation(observation, httpStatus);

  return NextResponse.json(payload, {
    status: httpStatus,
    headers: buildObservedHeaders(observation),
  });
};

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: '请求体必须是合法 JSON' },
      { status: 400 },
    );
  }

  if (!isRecord(rawBody)) {
    return NextResponse.json(
      { error: '请求体必须是对象' },
      { status: 400 },
    );
  }

  const sanitizedInput = sanitizeGeneratorInputPayload(rawBody);
  const inputResult = GeneratorInputSchema.safeParse(sanitizedInput);

  if (!inputResult.success) {
    return NextResponse.json(
      {
        error: '输入校验失败',
        details: formatSchemaError(inputResult.error),
      },
      { status: 400 },
    );
  }

  const modelResult = await generateRundownWithModel(inputResult.data);
  const output = modelResult.kind === 'success'
    ? modelResult.parsedOutput
    : buildLocalRundown(inputResult.data);
  const observation: GenerationObservation = modelResult.kind === 'success'
    ? {
        status: 'model_success',
        source: 'model',
        reason: 'none',
        model: modelResult.model,
      }
    : modelResult.kind === 'skipped'
      ? {
          status: 'model_skipped',
          source: 'fallback_local',
          reason: modelResult.reason,
          model: modelResult.model,
        }
      : {
          status: 'model_error',
          source: 'fallback_local',
          reason: modelResult.reason,
          model: modelResult.model,
        };
  const outputResult = GeneratorOutputSchema.safeParse(output);

  if (outputResult.success) {
    return respondWithObservedJson(outputResult.data, 200, observation);
  }

  const repairedOutput = repairGeneratorOutputPayload(output, inputResult.data);

  if (repairedOutput) {
    const repairedObservation: GenerationObservation = observation.source === 'model'
      ? {
          ...observation,
          status: 'model_error',
          reason: 'output_invalid',
        }
      : {
          ...observation,
          reason: 'output_invalid',
        };

    return respondWithObservedJson(repairedOutput, 200, repairedObservation);
  }

  const failedObservation: GenerationObservation = observation.source === 'model'
    ? {
        ...observation,
        status: 'model_error',
        reason: 'output_invalid',
      }
    : {
        status: 'fallback_local',
        source: 'fallback_local',
        reason: 'output_invalid',
        model: observation.model,
      };

  return respondWithObservedJson(
    {
      error: '生成结果校验失败',
      details: formatSchemaError(outputResult.error),
    },
    500,
    failedObservation,
  );
}
