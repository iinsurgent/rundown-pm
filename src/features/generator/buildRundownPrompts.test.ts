import { buildRundownPrompts } from './buildRundownPrompts';
import type { GeneratorInput } from './types';

const mockInput: GeneratorInput = {
  session_title: '618预热修护专场',
  live_type: '品牌自播',
  live_platform: '抖音',
  duration_minutes: 60,
  primary_goal: '转化',
  participants: [
    {
      name: '安安',
      role: '主播',
      notes: '负责主推产品讲解',
    },
  ],
  featured_products: [
    {
      product_name: '修护精华',
      product_role: '主推',
      priority: 1,
      key_selling_points: ['敏感期可用', '修护维稳'],
      offer_info: '前30分钟下单送小样',
    },
  ],
  target_audience: '换季敏感肌女性用户',
  promotion_mechanisms: ['前30分钟领券'],
  must_cover_points: ['成分安全'],
  style_tone: '专业但不生硬',
  constraints: ['避免医疗功效表述'],
  additional_notes: '前15分钟尽快把主推讲透',
};

describe('buildRundownPrompts', () => {
  it('should build separated system, developer and user prompts', () => {
    const prompts = buildRundownPrompts(mockInput);

    expect(prompts.systemPrompt).toContain('只输出合法 json');
    expect(prompts.developerPrompt).toContain('GeneratorOutput');
    expect(prompts.developerPrompt).toContain('不是逐字稿');
    expect(prompts.userPrompt).toContain('输入 json');
    expect(prompts.userPrompt).toContain('618预热修护专场');
    expect(prompts.userPrompt).toContain('session_summary');
    expect(prompts.userPrompt).toContain('rundown_items');
  });
});
