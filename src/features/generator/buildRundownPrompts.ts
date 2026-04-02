import type { GeneratorInput } from './types';

export type RundownPromptBundle = {
  systemPrompt: string;
  developerPrompt: string;
  userPrompt: string;
};

const OUTPUT_SHAPE_EXAMPLE = {
  session_summary: {
    summary_title: 'string',
    live_type: 'string',
    live_platform: 'string',
    total_duration_minutes: 60,
    primary_goal: 'string',
    overall_strategy: 'string',
    rhythm_overview: 'string',
    key_product_order: ['string'],
    key_interaction_points: ['string'],
    pending_items: ['string'],
  },
  rundown_items: [
    {
      row_no: 1,
      start_time: '00:00',
      end_time: '00:10',
      duration_minutes: 10,
      segment_name: 'string',
      segment_goal: 'string',
      owner: 'string',
      script_direction: 'string',
      related_products: ['string'],
      selling_points: ['string'],
      interaction_nodes: ['string'],
      conversion_action: 'string',
      operation_notes: ['string'],
      remark: 'string',
      info_status: '已确认',
    },
  ],
};

const buildCleanInputPayload = (input: GeneratorInput) => ({
  session_title: input.session_title,
  live_type: input.live_type,
  live_platform: input.live_platform,
  duration_minutes: input.duration_minutes,
  primary_goal: input.primary_goal,
  participants: input.participants.map(item => ({
    name: item.name,
    role: item.role,
    notes: item.notes,
  })),
  featured_products: input.featured_products.map(item => ({
    product_name: item.product_name,
    product_role: item.product_role,
    priority: item.priority,
    key_selling_points: item.key_selling_points,
    offer_info: item.offer_info,
  })),
  target_audience: input.target_audience,
  promotion_mechanisms: input.promotion_mechanisms,
  must_cover_points: input.must_cover_points,
  style_tone: input.style_tone,
  constraints: input.constraints,
  additional_notes: input.additional_notes,
});

export const buildRundownPrompts = (input: GeneratorInput): RundownPromptBundle => {
  const cleanInput = buildCleanInputPayload(input);

  const systemPrompt = [
    '你是一名资深直播策划助手，负责为中文直播场景生成可执行的直播 rundown。',
    '你的目标是输出一份可执行的结构化方案，而不是逐字稿。',
    '你必须只输出合法 json 对象，不要输出 markdown，不要输出解释。',
  ].join('\n');

  const developerPrompt = [
    '输出必须严格对齐 GeneratorOutput 结构。',
    '顶层只允许包含 session_summary 和 rundown_items 两个字段。',
    '不是逐字稿，不要编造输入里没有提供的优惠、价格、库存、嘉宾背景或产品事实。',
    '如果信息不足，使用待确认或 AI建议 标记，而不是编造完整信息。',
    'rundown_items 每一项都必须包含完整字段，info_status 只能是：已确认、待确认、AI建议。',
    '时间字段使用 HH:MM，输出语言使用简体中文，最终只返回 json。',
  ].join('\n');

  const userPrompt = [
    '请基于以下清洗后的输入 json，生成一份可执行的直播 rundown。',
    '输出目标必须严格对齐下面的 GeneratorOutput json 结构示例，字段名必须完全一致。',
    '',
    '输入 json：',
    JSON.stringify(cleanInput, null, 2),
    '',
    '输出 json 结构示例：',
    JSON.stringify(OUTPUT_SHAPE_EXAMPLE, null, 2),
  ].join('\n');

  return {
    systemPrompt,
    developerPrompt,
    userPrompt,
  };
};
