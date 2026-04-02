'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { exportRundownToExcel } from '@/features/generator/exportRundownToExcel';
import { generateRundown } from '@/features/generator/generateRundown';
import type {
  FeaturedProduct,
  GeneratorInput,
  GeneratorOutput,
  Participant,
  RundownItem,
} from '@/features/generator/types';
import {
  FEATURED_PRODUCT_ROLE_OPTIONS,
  LIVE_PLATFORM_OPTIONS,
  LIVE_TYPE_OPTIONS,
  PARTICIPANT_ROLE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
} from '@/features/generator/types';
import { Logo } from '@/templates/Logo';
import { cn } from '@/utils/Helpers';

const selectClassName
  = 'flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const textareaClassName
  = 'flex min-h-[104px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const cardClassName = 'rounded-2xl border border-border bg-card/80 p-6 shadow-sm';

const defaultInput: GeneratorInput = {
  session_title: '618预热修护专场',
  live_type: '品牌自播',
  live_platform: '抖音',
  duration_minutes: 60,
  primary_goal: '转化',
  participants: [
    {
      name: '安安',
      role: '主播',
      notes: '偏专业讲解，负责主推产品。',
    },
    {
      name: 'Luna',
      role: '品牌方',
      notes: '负责补充品牌信息与成分说明。',
    },
  ],
  featured_products: [
    {
      product_name: '修护精华',
      product_role: '主推',
      priority: 1,
      key_selling_points: ['敏感期可用', '修护维稳', '吸收快'],
      offer_info: '前30分钟下单送小样',
    },
    {
      product_name: '屏障面霜',
      product_role: '次推',
      priority: 2,
      key_selling_points: ['保湿封层', '适合换季', '可搭配精华'],
      offer_info: '套组价更优',
    },
  ],
  target_audience: '换季敏感肌女性用户',
  promotion_mechanisms: ['前30分钟领券', '下单送旅行装'],
  must_cover_points: ['成分安全', '适合敏感肌', '套组购买理由'],
  style_tone: '专业但不生硬',
  constraints: ['避免医疗功效表述', '价格口径以直播间为准'],
  additional_notes: '希望前15分钟尽快把主推精华讲透。',
};

const parseLines = (value: string) =>
  value
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean);

const createParticipant = (): Participant => ({
  name: '',
  role: '嘉宾',
  notes: '',
});

const createFeaturedProduct = (priority: number): FeaturedProduct => ({
  product_name: '',
  product_role: '次推',
  priority,
  key_selling_points: [],
  offer_info: '',
});

const FieldLabel = (props: {
  htmlFor: string;
  label: string;
  required?: boolean;
}) => (
  <Label htmlFor={props.htmlFor} className="flex items-center gap-1 text-sm font-medium text-foreground">
    <span>{props.label}</span>
    {props.required && <span className="text-destructive">*</span>}
  </Label>
);

const FormSection = (props: {
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-5 rounded-2xl border border-border/70 bg-background/70 p-5">
    <div className="space-y-1">
      <h2 className="text-base font-semibold">{props.title}</h2>
      <p className="text-sm text-muted-foreground">{props.description}</p>
    </div>
    {props.children}
  </section>
);

const TextListField = (props: {
  id: string;
  label: string;
  description?: string;
  placeholder: string;
  value: string[];
  required?: boolean;
  onChange: (value: string[]) => void;
}) => (
  <div className="space-y-2">
    <FieldLabel htmlFor={props.id} label={props.label} required={props.required} />
    {props.description && (
      <p className="text-sm text-muted-foreground">{props.description}</p>
    )}
    <textarea
      id={props.id}
      className={textareaClassName}
      placeholder={props.placeholder}
      value={props.value.join('\n')}
      onChange={event => props.onChange(parseLines(event.target.value))}
    />
    <p className="text-xs text-muted-foreground">支持逐行填写，系统会自动按列表形式参与生成。</p>
  </div>
);

const SummaryField = (props: {
  title: string;
  value: string;
}) => (
  <div className="rounded-xl bg-muted/35 p-4">
    <div className="text-xs tracking-[0.12em] text-muted-foreground">{props.title}</div>
    <div className="mt-2 text-sm font-medium leading-6 text-foreground">{props.value}</div>
  </div>
);

const ListContent = (props: {
  items: string[];
  emptyText?: string;
}) => (
  <>
    {props.items.length
      ? (
          <ul className="space-y-1.5 text-sm leading-6 text-muted-foreground">
            {props.items.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        )
      : (
          <div className="text-sm text-muted-foreground">{props.emptyText || '待补充'}</div>
        )}
  </>
);

const StatusPill = (props: { value: RundownItem['info_status'] }) => (
  <span
    className={cn(
      'inline-flex rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
      props.value === '已确认' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
      props.value === '待确认' && 'border-amber-200 bg-amber-50 text-amber-700',
      props.value === 'AI建议' && 'border-slate-200 bg-slate-50 text-slate-700',
    )}
  >
    {props.value}
  </span>
);

export const RundownGenerator = () => {
  const [formState, setFormState] = useState<GeneratorInput>(defaultInput);
  const [generatedOutput, setGeneratedOutput] = useState<GeneratorOutput | null>(null);
  const [generatedSessionTitle, setGeneratedSessionTitle] = useState(defaultInput.session_title);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const updateParticipant = <K extends keyof Participant>(
    index: number,
    key: K,
    value: Participant[K],
  ) => {
    setFormState((prev) => {
      const nextParticipants = [...prev.participants];
      const currentParticipant = nextParticipants[index];

      if (!currentParticipant) {
        return prev;
      }

      nextParticipants[index] = {
        ...currentParticipant,
        [key]: value,
      } as Participant;

      return {
        ...prev,
        participants: nextParticipants,
      };
    });
  };

  const updateProduct = <K extends keyof FeaturedProduct>(
    index: number,
    key: K,
    value: FeaturedProduct[K],
  ) => {
    setFormState((prev) => {
      const nextProducts = [...prev.featured_products];
      const currentProduct = nextProducts[index];

      if (!currentProduct) {
        return prev;
      }

      nextProducts[index] = {
        ...currentProduct,
        [key]: value,
      } as FeaturedProduct;

      return {
        ...prev,
        featured_products: nextProducts,
      };
    });
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMessage('');

    try {
      const output = await generateRundown(formState);
      setGeneratedOutput(output);
      setGeneratedSessionTitle(formState.session_title);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '生成失败，请稍后重试。',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportExcel = async () => {
    if (!generatedOutput) {
      return;
    }

    setIsExporting(true);
    setErrorMessage('');

    try {
      await exportRundownToExcel(generatedSessionTitle, generatedOutput);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '导出 Excel 失败，请稍后重试。',
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Logo />
            </Link>

            <div className="hidden h-6 w-px bg-border md:block" />

            <div>
              <div className="text-sm text-muted-foreground">Rundown 生成器</div>
              <div className="text-lg font-semibold">直播信息录入与结果预览</div>
            </div>
          </div>

          <Button asChild variant="outline">
            <Link href="/">返回首页</Link>
          </Button>
        </div>
      </div>

      <div className="mx-auto grid max-w-screen-2xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className={cn(cardClassName, 'space-y-6')}>
          <div className="space-y-2">
            <div className="text-xl font-semibold">直播信息填写</div>
            <p className="text-sm text-muted-foreground">
              按实际直播策划流程录入关键信息，系统会基于当前表单，通过本地 API 生成一版可继续调整的 Rundown 预览。
            </p>
          </div>

          <FormSection
            title="基础信息"
            description="先确定本场直播的主题、类型、平台、时长和主目标，生成结果会据此规划整体节奏。"
          >
            <div className="space-y-5">
              <div className="space-y-2">
                <FieldLabel htmlFor="session_title" label="直播主题" required />
                <Input
                  id="session_title"
                  required
                  placeholder="例如：618预热修护专场"
                  value={formState.session_title}
                  onChange={event => setFormState(prev => ({
                    ...prev,
                    session_title: event.target.value,
                  }))}
                />
              </div>

              <div className="grid gap-4 rounded-xl border border-border/60 bg-muted/15 p-4 md:grid-cols-2">
                <div className="space-y-2">
                  <FieldLabel htmlFor="live_type" label="直播类型" required />
                  <select
                    id="live_type"
                    className={selectClassName}
                    required
                    value={formState.live_type}
                    onChange={event => setFormState(prev => ({
                      ...prev,
                      live_type: event.target.value as GeneratorInput['live_type'],
                    }))}
                  >
                    {LIVE_TYPE_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <FieldLabel htmlFor="live_platform" label="直播平台" required />
                  <select
                    id="live_platform"
                    className={selectClassName}
                    required
                    value={formState.live_platform}
                    onChange={event => setFormState(prev => ({
                      ...prev,
                      live_platform: event.target.value as GeneratorInput['live_platform'],
                    }))}
                  >
                    {LIVE_PLATFORM_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <FieldLabel htmlFor="duration_minutes" label="直播时长（分钟）" required />
                  <Input
                    id="duration_minutes"
                    type="number"
                    min={30}
                    step={5}
                    required
                    placeholder="例如：60"
                    value={formState.duration_minutes}
                    onChange={event => setFormState(prev => ({
                      ...prev,
                      duration_minutes: Number(event.target.value) || 0,
                    }))}
                  />
                </div>

                <div className="space-y-2">
                  <FieldLabel htmlFor="primary_goal" label="本场主目标" required />
                  <select
                    id="primary_goal"
                    className={selectClassName}
                    required
                    value={formState.primary_goal}
                    onChange={event => setFormState(prev => ({
                      ...prev,
                      primary_goal: event.target.value as GeneratorInput['primary_goal'],
                    }))}
                  >
                    {PRIMARY_GOAL_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection
            title="参与人"
            description="录入本场直播的主播、嘉宾、品牌方或运营角色，生成结果会自动带入负责人字段。"
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">建议至少保留一位主播或主要讲解人。</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormState(prev => ({
                  ...prev,
                  participants: [...prev.participants, createParticipant()],
                }))}
              >
                新增参与人
              </Button>
            </div>

            <div className="space-y-4">
              {formState.participants.map((participant, index) => (
                <div key={`${participant.role}-${index}`} className="rounded-xl border border-border p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="text-sm font-semibold">
                      参与人
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={formState.participants.length === 1}
                      onClick={() => setFormState(prev => ({
                        ...prev,
                        participants: prev.participants.filter((_, itemIndex) => itemIndex !== index),
                      }))}
                    >
                      删除
                    </Button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <FieldLabel htmlFor={`participant_name_${index}`} label="姓名 / 称呼" required />
                      <Input
                        id={`participant_name_${index}`}
                        required
                        placeholder="例如：安安"
                        value={participant.name}
                        onChange={event => updateParticipant(index, 'name', event.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <FieldLabel htmlFor={`participant_role_${index}`} label="角色" required />
                      <select
                        id={`participant_role_${index}`}
                        className={selectClassName}
                        required
                        value={participant.role}
                        onChange={event => updateParticipant(index, 'role', event.target.value as Participant['role'])}
                      >
                        {PARTICIPANT_ROLE_OPTIONS.map(option => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <FieldLabel htmlFor={`participant_notes_${index}`} label="职责说明" />
                      <textarea
                        id={`participant_notes_${index}`}
                        className={textareaClassName}
                        placeholder="例如：负责主推产品讲解与互动承接"
                        value={participant.notes}
                        onChange={event => updateParticipant(index, 'notes', event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </FormSection>

          <FormSection
            title="主推内容"
            description="按结构化方式录入重点产品或主题内容，系统会根据优先级、角色和卖点安排讲解顺序。"
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">建议至少录入 1 个主推内容，卖点一行一条填写更利于后续生成。</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormState(prev => ({
                  ...prev,
                  featured_products: [
                    ...prev.featured_products,
                    createFeaturedProduct(prev.featured_products.length + 1),
                  ],
                }))}
              >
                新增主推内容
              </Button>
            </div>

            <div className="space-y-4">
              {formState.featured_products.map((product, index) => (
                <div key={`${product.product_name}-${index}`} className="rounded-xl border border-border p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="text-sm font-semibold">
                      主推内容
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={formState.featured_products.length === 1}
                      onClick={() => setFormState(prev => ({
                        ...prev,
                        featured_products: prev.featured_products.filter((_, itemIndex) => itemIndex !== index),
                      }))}
                    >
                      删除
                    </Button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <FieldLabel htmlFor={`product_name_${index}`} label="内容名称 / 产品名" required />
                      <Input
                        id={`product_name_${index}`}
                        required
                        placeholder="例如：修护精华"
                        value={product.product_name}
                        onChange={event => updateProduct(index, 'product_name', event.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <FieldLabel htmlFor={`product_role_${index}`} label="内容角色" required />
                      <select
                        id={`product_role_${index}`}
                        className={selectClassName}
                        required
                        value={product.product_role}
                        onChange={event => updateProduct(index, 'product_role', event.target.value as FeaturedProduct['product_role'])}
                      >
                        {FEATURED_PRODUCT_ROLE_OPTIONS.map(option => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <FieldLabel htmlFor={`product_priority_${index}`} label="讲解优先级" required />
                      <Input
                        id={`product_priority_${index}`}
                        type="number"
                        min={1}
                        required
                        placeholder="例如：1"
                        value={product.priority}
                        onChange={event => updateProduct(index, 'priority', Number(event.target.value) || index + 1)}
                      />
                    </div>

                    <div className="space-y-2">
                      <FieldLabel htmlFor={`product_offer_${index}`} label="优惠信息" />
                      <Input
                        id={`product_offer_${index}`}
                        placeholder="例如：前30分钟下单送小样"
                        value={product.offer_info}
                        onChange={event => updateProduct(index, 'offer_info', event.target.value)}
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <FieldLabel htmlFor={`product_points_${index}`} label="核心卖点" required />
                      <textarea
                        id={`product_points_${index}`}
                        className={textareaClassName}
                        required
                        placeholder={'一行一个卖点，例如：\n敏感期可用\n修护维稳'}
                        value={product.key_selling_points.join('\n')}
                        onChange={event => updateProduct(index, 'key_selling_points', parseLines(event.target.value))}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </FormSection>

          <FormSection
            title="补充信息"
            description="补充目标人群、促销机制、必讲信息和限制条件，能让生成结果更贴近真实直播执行。"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <FieldLabel htmlFor="target_audience" label="目标人群" />
                <Input
                  id="target_audience"
                  placeholder="例如：换季敏感肌女性用户"
                  value={formState.target_audience}
                  onChange={event => setFormState(prev => ({
                    ...prev,
                    target_audience: event.target.value,
                  }))}
                />
              </div>

              <div className="md:col-span-2">
                <TextListField
                  id="promotion_mechanisms"
                  label="促销机制"
                  description="填写本场已确定的福利、领券、赠品或时效机制。"
                  placeholder={'一行一个机制，例如：\n前30分钟领券\n下单送旅行装'}
                  value={formState.promotion_mechanisms}
                  onChange={value => setFormState(prev => ({
                    ...prev,
                    promotion_mechanisms: value,
                  }))}
                />
              </div>

              <div className="md:col-span-2">
                <TextListField
                  id="must_cover_points"
                  label="必讲信息"
                  description="填写这场直播必须讲清楚的卖点、口径或重点信息。"
                  placeholder={'一行一项，例如：\n成分安全\n适合敏感肌'}
                  value={formState.must_cover_points}
                  onChange={value => setFormState(prev => ({
                    ...prev,
                    must_cover_points: value,
                  }))}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <FieldLabel htmlFor="style_tone" label="话术风格" />
                <Input
                  id="style_tone"
                  placeholder="例如：专业但不生硬"
                  value={formState.style_tone}
                  onChange={event => setFormState(prev => ({
                    ...prev,
                    style_tone: event.target.value,
                  }))}
                />
              </div>

              <div className="md:col-span-2">
                <TextListField
                  id="constraints"
                  label="约束条件"
                  description="填写需要特别注意的合规、价格、库存或表达限制。"
                  placeholder={'一行一项，例如：\n避免医疗功效表述\n价格口径以直播间为准'}
                  value={formState.constraints}
                  onChange={value => setFormState(prev => ({
                    ...prev,
                    constraints: value,
                  }))}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <FieldLabel htmlFor="additional_notes" label="补充备注" />
                <textarea
                  id="additional_notes"
                  className={textareaClassName}
                  placeholder="填写本场特殊说明、执行要求或你希望 AI 重点考虑的内容"
                  value={formState.additional_notes}
                  onChange={event => setFormState(prev => ({
                    ...prev,
                    additional_notes: event.target.value,
                  }))}
                />
              </div>
            </div>
          </FormSection>

          <div className="flex items-center justify-between gap-4 border-t border-border pt-6 max-sm:flex-col max-sm:items-stretch">
            <p className="text-sm text-muted-foreground">
              当前通过本地 API 路由生成结果，不接真实 AI，也不调用数据库。
            </p>

            <Button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                void handleGenerate();
              }}
            >
              {isGenerating ? '生成中...' : '生成 Rundown'}
            </Button>
          </div>
        </section>

        <section className="space-y-6">
          <div className={cn(cardClassName, 'space-y-4')}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xl font-semibold">生成结果预览</div>
                <p className="text-sm text-muted-foreground">
                  右侧结果按「场次摘要」和「Rundown 明细表格」展示，结构可直接继续演进到 Excel 导出。
                </p>
              </div>

              {generatedOutput && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isExporting}
                    onClick={() => {
                      void handleExportExcel();
                    }}
                  >
                    {isExporting ? '导出中...' : '导出 Excel'}
                  </Button>

                  <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                    本地 API
                  </span>
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}

            {!generatedOutput && (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 px-5 py-8">
                <div className="text-sm font-medium text-foreground">等待生成本场 Rundown</div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  完成左侧信息填写后，点击“生成 Rundown”，这里会展示场次摘要与执行明细预览。
                </p>
              </div>
            )}
          </div>

          {generatedOutput && (
            <>
              <div className={cardClassName}>
                <div className="mb-4">
                  <div className="text-lg font-semibold">场次摘要</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    展示本场直播的核心概览、整体策略、主推顺序和待确认项。
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <SummaryField
                    title="摘要标题"
                    value={generatedOutput.session_summary.summary_title}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SummaryField
                      title="直播类型"
                      value={generatedOutput.session_summary.live_type}
                    />
                    <SummaryField
                      title="直播平台"
                      value={generatedOutput.session_summary.live_platform}
                    />
                    <SummaryField
                      title="总时长"
                      value={`${generatedOutput.session_summary.total_duration_minutes} 分钟`}
                    />
                    <SummaryField
                      title="本场主目标"
                      value={generatedOutput.session_summary.primary_goal}
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-border p-4">
                    <div className="text-sm font-semibold">整体策略</div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {generatedOutput.session_summary.overall_strategy}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <div className="text-sm font-semibold">节奏概览</div>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {generatedOutput.session_summary.rhythm_overview}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <div className="text-sm font-semibold">主推顺序</div>
                    <div className="mt-2">
                      <ListContent
                        items={generatedOutput.session_summary.key_product_order}
                        emptyText="主推顺序待生成"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border p-4">
                    <div className="text-sm font-semibold">关键互动节点</div>
                    <div className="mt-2">
                      <ListContent
                        items={generatedOutput.session_summary.key_interaction_points}
                        emptyText="关键互动节点待生成"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border p-4">
                  <div className="text-sm font-semibold">待确认项</div>
                  <div className="mt-2">
                    <ListContent
                      items={generatedOutput.session_summary.pending_items}
                      emptyText="当前没有额外待确认项"
                    />
                  </div>
                </div>
              </div>

              <div className={cardClassName}>
                <div className="mb-4">
                  <div className="text-lg font-semibold">Rundown 明细表格</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    按 Excel 导出顺序展示每个执行环节，便于后续继续扩展为正式导出能力。
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <Table className="min-w-[1500px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="whitespace-nowrap">序号</TableHead>
                        <TableHead className="whitespace-nowrap">开始时间</TableHead>
                        <TableHead className="whitespace-nowrap">结束时间</TableHead>
                        <TableHead className="whitespace-nowrap">时长（分钟）</TableHead>
                        <TableHead className="whitespace-nowrap">环节名称</TableHead>
                        <TableHead className="whitespace-nowrap">环节目标</TableHead>
                        <TableHead className="whitespace-nowrap">负责人</TableHead>
                        <TableHead className="whitespace-nowrap">话术方向</TableHead>
                        <TableHead className="whitespace-nowrap">关联内容 / 产品</TableHead>
                        <TableHead className="whitespace-nowrap">核心卖点</TableHead>
                        <TableHead className="whitespace-nowrap">互动节点</TableHead>
                        <TableHead className="whitespace-nowrap">转化动作</TableHead>
                        <TableHead className="whitespace-nowrap">运营备注</TableHead>
                        <TableHead className="whitespace-nowrap">备注</TableHead>
                        <TableHead className="whitespace-nowrap">信息状态</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {generatedOutput.rundown_items.map(item => (
                        <TableRow key={item.row_no}>
                          <TableCell className="align-top text-sm font-medium">{item.row_no}</TableCell>
                          <TableCell className="align-top text-sm text-muted-foreground">{item.start_time}</TableCell>
                          <TableCell className="align-top text-sm text-muted-foreground">{item.end_time}</TableCell>
                          <TableCell className="align-top text-sm text-muted-foreground">{item.duration_minutes}</TableCell>
                          <TableCell className="align-top text-sm font-medium">{item.segment_name}</TableCell>
                          <TableCell className="align-top text-sm text-muted-foreground">{item.segment_goal}</TableCell>
                          <TableCell className="align-top text-sm text-muted-foreground">{item.owner}</TableCell>
                          <TableCell className="min-w-[240px] align-top text-sm text-muted-foreground">
                            {item.script_direction}
                          </TableCell>
                          <TableCell className="min-w-[180px] align-top">
                            <ListContent items={item.related_products} emptyText="无" />
                          </TableCell>
                          <TableCell className="min-w-[180px] align-top">
                            <ListContent items={item.selling_points} emptyText="待补充" />
                          </TableCell>
                          <TableCell className="min-w-[180px] align-top">
                            <ListContent items={item.interaction_nodes} emptyText="待补充" />
                          </TableCell>
                          <TableCell className="min-w-[220px] align-top text-sm text-muted-foreground">
                            {item.conversion_action}
                          </TableCell>
                          <TableCell className="min-w-[200px] align-top">
                            <ListContent items={item.operation_notes} emptyText="无" />
                          </TableCell>
                          <TableCell className="min-w-[220px] align-top text-sm text-muted-foreground">
                            {item.remark}
                          </TableCell>
                          <TableCell className="align-top">
                            <StatusPill value={item.info_status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
