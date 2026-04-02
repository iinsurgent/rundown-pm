import type {
  FeaturedProduct,
  GeneratorInput,
  GeneratorOutput,
  Participant,
  RundownItem,
} from './types';

type SegmentDraft = Omit<RundownItem, 'row_no' | 'start_time' | 'end_time'>;

const joinList = (items: string[], fallback: string) => {
  const filtered = items.filter(Boolean);
  return filtered.length ? filtered.join('、') : fallback;
};

const formatMinutes = (minutes: number) => {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const distributeDurations = (total: number, weights: number[]) => {
  const safeWeights = weights.map(weight => (weight > 0 ? weight : 1));
  const sum = safeWeights.reduce((acc, weight) => acc + weight, 0);
  const base = safeWeights.map(weight => Math.floor((total * weight) / sum));
  let remainder = total - base.reduce((acc, value) => acc + value, 0);
  let index = 0;

  while (remainder > 0) {
    const targetIndex = index % base.length;
    base[targetIndex] = (base[targetIndex] ?? 0) + 1;
    remainder -= 1;
    index += 1;
  }

  return base;
};

export const buildLocalRundown = (input: GeneratorInput): GeneratorOutput => {
  const total = Math.max(input.duration_minutes || 60, 30);
  const liveTypeFocusMap: Record<GeneratorInput['live_type'], string> = {
    品牌自播: '先建立品牌信任，再推进重点产品转化',
    达人带货直播: '先用体验感和人设信任建立说服力，再推进成交',
    大促节点直播: '先拉起节点氛围和福利感，再集中推进转化',
    新品发布直播: '先讲清新品亮点和上新价值，再安排购买引导',
  };
  const platformRhythmMap: Record<GeneratorInput['live_platform'], string> = {
    抖音: '节奏更快，信息点需要更集中',
    淘宝直播: '商品权益和购买说明需要更完整',
    京东直播: '商品信息、价格权益和履约信任要讲得更清楚',
    快手: '互动感和信任感要更强',
    视频号: '讲解节奏可以更稳，适合增强专业解释',
    小红书: '表达要更自然，突出种草和场景感',
    其他: '按实际平台节奏微调执行',
  };
  const goalActionMap: Record<GeneratorInput['primary_goal'], string> = {
    转化: '集中推动下单、加购与成交',
    拉新: '强调关注、停留和后续触达',
    品牌传播: '突出品牌认知、核心信息和场次表达',
    清库存: '强化福利时效与价格驱动',
    新品发布: '突出新品亮点、首发信息和购买理由',
  };

  const products = input.featured_products
    .slice()
    .filter(item => item.product_name.trim())
    .sort((a, b) => a.priority - b.priority);
  const participants = input.participants.filter(item => item.name.trim());
  const safeParticipants: Participant[] = participants.length
    ? participants
    : [{ name: '待确认人员', role: '主播', notes: '负责人待补充' }];
  const mainHost = safeParticipants.find(item => item.role === '主播') ?? safeParticipants[0]!;
  const ownerPool = safeParticipants.map(item => `${item.name}（${item.role}）`);
  const participantSummary = ownerPool.join(' / ');
  const safeProducts: FeaturedProduct[] = products.length
    ? products
    : [{
        product_name: '重点内容待补充',
        product_role: '主推',
        priority: 1,
        key_selling_points: [],
        offer_info: '',
      }];
  const maxProductGroups = total >= 90 ? 3 : total >= 55 ? 2 : 1;
  const groupedProducts = (() => {
    if (safeProducts.length <= maxProductGroups) {
      return safeProducts.map(product => ({
        title: product.product_name,
        products: [product],
      }));
    }

    if (maxProductGroups === 1) {
      return [{
        title: `${safeProducts[0]!.product_name} 等重点内容`,
        products: safeProducts,
      }];
    }

    const headGroups = safeProducts
      .slice(0, maxProductGroups - 1)
      .map(product => ({
        title: product.product_name,
        products: [product],
      }));

    return [
      ...headGroups,
      {
        title: '补充内容与组合推进',
        products: safeProducts.slice(maxProductGroups - 1),
      },
    ];
  })();

  const introDuration = Math.min(Math.max(Math.round(total * 0.15), 6), 12);
  const closingDuration = Math.min(Math.max(Math.round(total * 0.18), 8), 15);
  const productDurations = distributeDurations(
    total - introDuration - closingDuration,
    groupedProducts.map((group, groupIndex) => (
      group.products.reduce((sum, product) => {
        const roleWeight = product.product_role === '主推' ? 1.4 : product.product_role === '福利款' ? 0.8 : 1;
        return sum + roleWeight;
      }, groupIndex === 0 ? 1.2 : 1)
    )),
  );

  const primaryProductName = safeProducts[0]!.product_name;
  const productOrder = safeProducts.map(item => item.product_name);
  const mustCoverText = joinList(input.must_cover_points, '核心卖点待补充');
  const promotionText = joinList(input.promotion_mechanisms, '福利机制待确认');
  const targetAudienceText = input.target_audience || '目标人群待确认';
  const styleToneText = input.style_tone || '清晰专业';
  const constraintsText = joinList(input.constraints, '合规与口径限制待确认');
  const typeFocusText = liveTypeFocusMap[input.live_type];
  const platformRhythmText = platformRhythmMap[input.live_platform];
  const goalActionText = goalActionMap[input.primary_goal];

  const segmentDrafts: SegmentDraft[] = [
    {
      segment_name: '开场定调',
      segment_goal: `围绕“${input.primary_goal}”目标建立主题认知并拉起停留`,
      owner: participantSummary,
      script_direction: `围绕“${input.session_title}”明确本场主题、平台节奏和目标人群，语气保持${styleToneText}，先把用户带进直播语境。`,
      related_products: [],
      selling_points: input.must_cover_points.length ? input.must_cover_points.slice(0, 2) : ['主题卖点待补充'],
      interaction_nodes: input.promotion_mechanisms.length
        ? [`开场说明福利机制：${input.promotion_mechanisms[0]}`, '引导评论区反馈当前需求']
        : ['引导评论区反馈当前需求', '福利机制待确认后补充说明'],
      conversion_action: `${goalActionText}，并先交代本场核心节奏。`,
      operation_notes: ['展示场次主题', `按 ${input.live_platform} 节奏控制开场信息密度`],
      remark: input.additional_notes
        ? `补充说明：${input.additional_notes}`
        : '如有特殊口径或流程要求，建议在生成前补充备注。',
      info_status: 'AI建议',
      duration_minutes: introDuration,
    },
    ...groupedProducts.map((group, index) => {
      const sellingPoints = group.products.flatMap(product => product.key_selling_points).filter(Boolean);
      const offers = group.products.map(product => product.offer_info).filter(Boolean);
      const owners = index === 0 && ownerPool.length > 1
        ? `${ownerPool[0]} / ${ownerPool[1]}`
        : ownerPool[index % ownerPool.length] || `${mainHost.name}（${mainHost.role}）`;
      const relatedProductNames = group.products.map(product => product.product_name);
      const hasMissingInfo = group.products.some(product => !product.offer_info || !product.key_selling_points.length);

      return {
        segment_name: group.products.length === 1
          ? `${group.products[0]!.product_name} 重点讲解`
          : group.title,
        segment_goal: group.products.some(product => product.product_role === '主推')
          ? '讲透重点内容并建立明确购买理由'
          : '承接前一段内容，推进组合购买或补充解释',
        owner: owners,
        script_direction: `围绕 ${relatedProductNames.join('、')} 展开讲解，重点回应 ${targetAudienceText} 的使用场景和关注点，表达风格保持${styleToneText}。`,
        related_products: relatedProductNames,
        selling_points: sellingPoints.length ? sellingPoints : input.must_cover_points.slice(0, 2),
        interaction_nodes: [
          `围绕 ${joinList(group.products.flatMap(product => product.key_selling_points).slice(0, 2), '核心卖点')} 发起提问`,
          input.promotion_mechanisms[0] ? `在合适节点口播 ${input.promotion_mechanisms[0]}` : '福利口径待确认后补充互动提醒',
        ],
        conversion_action: offers.length
          ? `结合 ${joinList(offers, '福利信息待补充')} 推进 ${input.primary_goal}。`
          : `先讲清购买理由，再补充优惠信息后推进 ${input.primary_goal}。`,
        operation_notes: [
          `按优先级展示 ${relatedProductNames.join('、')} 的链接与素材`,
          constraintsText,
        ],
        remark: hasMissingInfo
          ? '当前有产品卖点或优惠信息未补全，建议生成后人工确认。'
          : `结合 ${input.live_platform} 平台节奏控制讲解密度。`,
        info_status: hasMissingInfo ? '待确认' as const : 'AI建议' as const,
        duration_minutes: productDurations[index]!,
      };
    }),
    {
      segment_name: '收尾冲刺',
      segment_goal: `回收意向用户并完成“${input.primary_goal}”的最后推进`,
      owner: `${mainHost.name}（${mainHost.role}）`,
      script_direction: `回顾 ${input.session_title} 的核心信息，再次强调 ${joinList(productOrder, '重点内容')} 与福利机制，用${styleToneText}的方式推动最后一轮决策。`,
      related_products: productOrder,
      selling_points: input.must_cover_points.length ? input.must_cover_points : [mustCoverText],
      interaction_nodes: input.promotion_mechanisms.length
        ? ['最后一轮答疑', `再次强调 ${input.promotion_mechanisms[0]}`]
        : ['最后一轮答疑', '福利机制待补充'],
      conversion_action: `总结购买理由、福利机制和时效，完成 ${input.primary_goal} 的最后一轮提醒。`,
      operation_notes: ['固定展示福利与时效信息', constraintsText],
      remark: input.constraints.length
        ? `执行时请重点注意：${constraintsText}`
        : '最终价格、库存和合规信息建议人工确认后再执行。',
      info_status: input.constraints.length ? '已确认' as const : '待确认' as const,
      duration_minutes: closingDuration,
    },
  ];

  let currentStart = 0;
  const rundownItems: RundownItem[] = segmentDrafts.map((segment, index) => {
    const start = currentStart;
    const end = currentStart + segment.duration_minutes;
    currentStart = end;

    return {
      row_no: index + 1,
      start_time: formatMinutes(start),
      end_time: formatMinutes(end),
      duration_minutes: segment.duration_minutes,
      segment_name: segment.segment_name,
      segment_goal: segment.segment_goal,
      owner: segment.owner,
      script_direction: segment.script_direction,
      related_products: segment.related_products,
      selling_points: segment.selling_points.length ? segment.selling_points : ['信息待补充'],
      interaction_nodes: segment.interaction_nodes,
      conversion_action: segment.conversion_action,
      operation_notes: segment.operation_notes,
      remark: segment.remark,
      info_status: segment.info_status,
    };
  });

  const pendingItems = [
    input.target_audience ? '' : '目标人群待确认',
    input.promotion_mechanisms.length ? '' : '促销机制待确认',
    input.must_cover_points.length ? '' : '必讲信息待补充',
    input.style_tone ? '' : '话术风格待确认',
    input.constraints.length ? '' : '约束条件待确认',
    input.additional_notes ? '' : '补充备注为空，可按实际需求再细化',
    participants.length ? '' : '参与人待确认',
    ...safeProducts.flatMap(product => [
      product.key_selling_points.length ? '' : `${product.product_name} 卖点待补充`,
      product.offer_info ? '' : `${product.product_name} 优惠信息待确认`,
    ]),
  ].filter(Boolean);

  return {
    session_summary: {
      summary_title: `${input.session_title} · ${input.live_platform}${input.live_type} Rundown 摘要`,
      live_type: input.live_type,
      live_platform: input.live_platform,
      total_duration_minutes: total,
      primary_goal: input.primary_goal,
      overall_strategy: `本场按 ${input.live_type} 思路规划，核心围绕“${input.primary_goal}”展开。优先服务 ${targetAudienceText}，先打透 ${primaryProductName}，再结合 ${promotionText} 推进转化；整体表达保持${styleToneText}，并兼顾 ${platformRhythmText}。`,
      rhythm_overview: segmentDrafts.map(item => item.segment_name).join(' -> '),
      key_product_order: productOrder,
      key_interaction_points: [
        `开场围绕 ${targetAudienceText} 收集需求`,
        input.promotion_mechanisms[0] ? `中段穿插 ${input.promotion_mechanisms[0]}` : '中段福利节点待确认',
        `${typeFocusText}，收尾阶段集中完成 ${input.primary_goal}`,
      ],
      pending_items: pendingItems,
    },
    rundown_items: rundownItems,
  };
};
