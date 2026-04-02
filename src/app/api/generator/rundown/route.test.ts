import { afterEach, beforeEach, vi } from 'vitest';

import { POST } from './route';

describe('generator rundown route', () => {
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

  it('should reject invalid json body', async () => {
    const request = new Request('http://localhost/api/generator/rundown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: '{',
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error).toBe('请求体必须是合法 JSON');
  });

  it('should sanitize and validate input before generation', async () => {
    const request = new Request('http://localhost/api/generator/rundown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_title: '  618预热修护专场  ',
        live_type: ' 品牌自播 ',
        live_platform: ' 抖音 ',
        duration_minutes: '60',
        primary_goal: ' 转化 ',
        participants: [
          { name: ' 安安 ', role: ' 主播 ', notes: ' 负责主讲 ' },
          { name: '安安', role: '主播', notes: '重复项' },
          { name: '   ', role: '嘉宾', notes: '' },
        ],
        featured_products: [
          {
            product_name: ' 屏障面霜 ',
            product_role: ' 次推 ',
            priority: 2,
            key_selling_points: [' 保湿封层 ', '保湿封层', ' 适合换季 '],
            offer_info: ' 套组价更优 ',
          },
          {
            product_name: ' 修护精华 ',
            product_role: ' 主推 ',
            priority: '1',
            key_selling_points: [' 敏感期可用 ', ' 修护维稳 '],
            offer_info: ' 前30分钟下单送小样 ',
          },
        ],
        target_audience: ' 换季敏感肌女性用户 ',
        promotion_mechanisms: [' 前30分钟领券 ', '前30分钟领券', ' 下单送旅行装 '],
        must_cover_points: [' 成分安全 ', ' 成分安全 ', '适合敏感肌'],
        style_tone: ' 专业但不生硬 ',
        constraints: [' 避免医疗功效表述 ', ' 价格口径以直播间为准 '],
        additional_notes: ' 希望前15分钟尽快把主推精华讲透。 ',
      }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('x-rundown-generation-status')).toBe('model_skipped');
    expect(response.headers.get('x-rundown-generation-source')).toBe('fallback_local');
    expect(response.headers.get('x-rundown-generation-reason')).toBe('no_api_key');
    expect(response.headers.get('x-rundown-generation-model')).toBe('deepseek-chat');
    expect(payload.session_summary.summary_title).toContain('618预热修护专场');
    expect(payload.session_summary.summary_title).not.toContain('  ');
    expect(payload.session_summary.key_product_order).toEqual(['修护精华', '屏障面霜']);
    expect(payload.rundown_items[0].owner).toContain('安安');
  });

  it('should return validation error for invalid required input', async () => {
    const request = new Request('http://localhost/api/generator/rundown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_title: '   ',
        live_type: '品牌自播',
        live_platform: '抖音',
        duration_minutes: 0,
        primary_goal: '转化',
        participants: [],
        featured_products: [],
        target_audience: '',
        promotion_mechanisms: [],
        must_cover_points: [],
        style_tone: '',
        constraints: [],
        additional_notes: '',
      }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error).toBe('输入校验失败');
    expect(payload.details.field_errors.session_title).toBeDefined();
    expect(payload.details.field_errors.participants).toBeDefined();
    expect(payload.details.field_errors.featured_products).toBeDefined();
  });

  it('should expose model_error headers when model response is invalid and fallback is used', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_BASE_URL = 'https://api.deepseek.com';
    process.env.AI_MODEL = 'deepseek-chat';

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        choices: [
          {
            message: {
              content: '{invalid json',
            },
          },
        ],
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    ));

    const request = new Request('http://localhost/api/generator/rundown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_title: '618预热修护专场',
        live_type: '品牌自播',
        live_platform: '抖音',
        duration_minutes: 60,
        primary_goal: '转化',
        participants: [
          { name: '安安', role: '主播', notes: '负责主讲' },
        ],
        featured_products: [
          {
            product_name: '修护精华',
            product_role: '主推',
            priority: 1,
            key_selling_points: ['敏感期可用'],
            offer_info: '前30分钟下单送小样',
          },
        ],
        target_audience: '',
        promotion_mechanisms: [],
        must_cover_points: [],
        style_tone: '',
        constraints: [],
        additional_notes: '',
      }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('x-rundown-generation-status')).toBe('model_error');
    expect(response.headers.get('x-rundown-generation-source')).toBe('fallback_local');
    expect(response.headers.get('x-rundown-generation-reason')).toBe('parse_failed');
    expect(response.headers.get('x-rundown-generation-model')).toBe('deepseek-chat');
    expect(payload.session_summary.summary_title).toContain('618预热修护专场');
  });

  it('should expose model_success headers when model response is valid', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_BASE_URL = 'https://api.deepseek.com';
    process.env.AI_MODEL = 'deepseek-chat';

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                session_summary: {
                  summary_title: '618预热修护专场 · 抖音品牌自播 Rundown 摘要',
                  live_type: '品牌自播',
                  live_platform: '抖音',
                  total_duration_minutes: 60,
                  primary_goal: '转化',
                  overall_strategy: '先打透主推内容，再推进转化。',
                  rhythm_overview: '开场定调 -> 主推讲解 -> 收尾冲刺',
                  key_product_order: ['修护精华'],
                  key_interaction_points: ['开场收集需求'],
                  pending_items: ['最终价格待确认'],
                },
                rundown_items: [
                  {
                    row_no: 1,
                    start_time: '00:00',
                    end_time: '00:10',
                    duration_minutes: 10,
                    segment_name: '开场定调',
                    segment_goal: '建立主题认知并拉起停留',
                    owner: '安安（主播）',
                    script_direction: '先讲主题和节奏。',
                    related_products: ['修护精华'],
                    selling_points: ['敏感期可用'],
                    interaction_nodes: ['评论区反馈需求'],
                    conversion_action: '先提醒领券。',
                    operation_notes: ['展示主题卡片'],
                    remark: '价格口径待确认。',
                    info_status: 'AI建议',
                  },
                ],
              }),
            },
          },
        ],
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    ));

    const request = new Request('http://localhost/api/generator/rundown', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session_title: '618预热修护专场',
        live_type: '品牌自播',
        live_platform: '抖音',
        duration_minutes: 60,
        primary_goal: '转化',
        participants: [
          { name: '安安', role: '主播', notes: '负责主讲' },
        ],
        featured_products: [
          {
            product_name: '修护精华',
            product_role: '主推',
            priority: 1,
            key_selling_points: ['敏感期可用'],
            offer_info: '前30分钟下单送小样',
          },
        ],
        target_audience: '',
        promotion_mechanisms: [],
        must_cover_points: [],
        style_tone: '',
        constraints: [],
        additional_notes: '',
      }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('x-rundown-generation-status')).toBe('model_success');
    expect(response.headers.get('x-rundown-generation-source')).toBe('model');
    expect(response.headers.get('x-rundown-generation-reason')).toBe('none');
    expect(response.headers.get('x-rundown-generation-model')).toBe('deepseek-chat');
    expect(payload.session_summary.summary_title).toContain('618预热修护专场');
  });
});
