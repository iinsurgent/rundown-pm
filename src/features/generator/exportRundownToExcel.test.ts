import {
  buildRundownExportFilename,
  buildRundownWorkbook,
} from './exportRundownToExcel';
import type { GeneratorOutput } from './types';

const mockOutput: GeneratorOutput = {
  session_summary: {
    summary_title: '618预热修护专场 · 抖音品牌自播 Rundown 摘要',
    live_type: '品牌自播',
    live_platform: '抖音',
    total_duration_minutes: 60,
    primary_goal: '转化',
    overall_strategy: '先打透主推内容，再推进转化。',
    rhythm_overview: '开场定调 -> 主推讲解 -> 收尾冲刺',
    key_product_order: ['修护精华', '屏障面霜'],
    key_interaction_points: ['开场收集需求', '中段提醒领券'],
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
    {
      row_no: 2,
      start_time: '00:10',
      end_time: '00:20',
      duration_minutes: 10,
      segment_name: '主推讲解',
      segment_goal: '强化卖点并推进下单',
      owner: 'Luna（品牌方）',
      script_direction: '补充产品卖点和适用场景。',
      related_products: ['屏障面霜'],
      selling_points: ['保湿封层'],
      interaction_nodes: ['提醒评论区提问'],
      conversion_action: '引导进入套组购买。',
      operation_notes: ['切换套组权益卡'],
      remark: '优惠信息待二次确认。',
      info_status: '待确认',
    },
    {
      row_no: 3,
      start_time: '00:20',
      end_time: '00:30',
      duration_minutes: 10,
      segment_name: '收尾冲刺',
      segment_goal: '完成收尾转化',
      owner: '安安（主播）',
      script_direction: '总结重点内容和福利。',
      related_products: ['修护精华', '屏障面霜'],
      selling_points: ['套组更划算'],
      interaction_nodes: ['最后一轮答疑'],
      conversion_action: '提醒尽快完成下单。',
      operation_notes: ['固定展示福利信息'],
      remark: '已确认收尾口径。',
      info_status: '已确认',
    },
  ],
};

describe('exportRundownToExcel', () => {
  it('should build a formatted session summary worksheet', async () => {
    const workbook = await buildRundownWorkbook(mockOutput);
    const worksheet = workbook.getWorksheet('场次摘要');

    expect(worksheet).toBeDefined();

    if (!worksheet) {
      throw new Error('Missing 场次摘要 worksheet');
    }

    expect(worksheet.getCell('A1').value).toBe('直播场次摘要');
    expect(worksheet.getCell('A4').value).toBe('摘要标题');
    expect(worksheet.getCell('B4').value).toBe('618预热修护专场 · 抖音品牌自播 Rundown 摘要');
    expect(worksheet.getCell('A16').value).toBe('待确认项');
    expect(worksheet.getCell('B17').value).toBe('最终价格待确认');
    expect(worksheet.getCell('A16').style.fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFEDD5' },
    });
  });

  it('should build a formatted rundown worksheet with freeze, filter and status styles', async () => {
    const workbook = await buildRundownWorkbook(mockOutput);
    const worksheet = workbook.getWorksheet('Rundown 明细');

    expect(worksheet).toBeDefined();

    if (!worksheet) {
      throw new Error('Missing Rundown 明细 worksheet');
    }

    expect(worksheet.views[0]).toMatchObject({
      state: 'frozen',
      ySplit: 1,
      showGridLines: false,
    });
    expect(worksheet.autoFilter).toMatchObject({
      from: { row: 1, column: 1 },
      to: { row: 1, column: 15 },
    });
    expect(worksheet.getRow(1).getCell(1).value).toBe('序号');
    expect(worksheet.getRow(1).getCell(15).value).toBe('信息状态');
    expect(worksheet.getCell('A1').style.fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF334155' },
    });
    expect(worksheet.getCell('O2').style.fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' },
    });
    expect(worksheet.getCell('O3').style.fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF3C7' },
    });
    expect(worksheet.getCell('O4').style.fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDCFCE7' },
    });
  });

  it('should build a readable excel filename', () => {
    const filename = buildRundownExportFilename(
      '618/预热:修护专场',
      new Date('2026-04-01T10:00:00+08:00'),
    );

    expect(filename).toBe('618-预热-修护专场-2026-04-01.xlsx');
  });
});
