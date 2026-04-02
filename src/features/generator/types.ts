import { z } from 'zod';

export const PARTICIPANT_ROLE_VALUES = ['主播', '嘉宾', '品牌方', '运营'] as const;
export const FEATURED_PRODUCT_ROLE_VALUES = ['主推', '次推', '福利款'] as const;
export const LIVE_TYPE_VALUES = ['品牌自播', '达人带货直播', '大促节点直播', '新品发布直播'] as const;
export const LIVE_PLATFORM_VALUES = ['抖音', '淘宝直播', '京东直播', '快手', '视频号', '小红书', '其他'] as const;
export const PRIMARY_GOAL_VALUES = ['转化', '拉新', '品牌传播', '清库存', '新品发布'] as const;
export const INFO_STATUS_VALUES = ['已确认', '待确认', 'AI建议'] as const;

export type ParticipantRole = (typeof PARTICIPANT_ROLE_VALUES)[number];
export type FeaturedProductRole = (typeof FEATURED_PRODUCT_ROLE_VALUES)[number];
export type LiveType = (typeof LIVE_TYPE_VALUES)[number];
export type LivePlatform = (typeof LIVE_PLATFORM_VALUES)[number];
export type PrimaryGoal = (typeof PRIMARY_GOAL_VALUES)[number];
export type InfoStatus = (typeof INFO_STATUS_VALUES)[number];

const RequiredTextSchema = z.string().trim().min(1);
const OptionalTextSchema = z.string().trim();
const StringListSchema = z.array(RequiredTextSchema);

export const ParticipantRoleSchema = z.enum(PARTICIPANT_ROLE_VALUES);
export const FeaturedProductRoleSchema = z.enum(FEATURED_PRODUCT_ROLE_VALUES);
export const LiveTypeSchema = z.enum(LIVE_TYPE_VALUES);
export const LivePlatformSchema = z.enum(LIVE_PLATFORM_VALUES);
export const PrimaryGoalSchema = z.enum(PRIMARY_GOAL_VALUES);
export const InfoStatusSchema = z.enum(INFO_STATUS_VALUES);

export const ParticipantSchema = z.object({
  name: RequiredTextSchema,
  role: ParticipantRoleSchema,
  notes: OptionalTextSchema,
}).strict();

export type Participant = z.infer<typeof ParticipantSchema>;

export const FeaturedProductSchema = z.object({
  product_name: RequiredTextSchema,
  product_role: FeaturedProductRoleSchema,
  priority: z.number().int().min(1),
  key_selling_points: StringListSchema,
  offer_info: OptionalTextSchema,
}).strict();

export type FeaturedProduct = z.infer<typeof FeaturedProductSchema>;

export const GeneratorInputSchema = z.object({
  session_title: RequiredTextSchema,
  live_type: LiveTypeSchema,
  live_platform: LivePlatformSchema,
  duration_minutes: z.number().int().min(1),
  primary_goal: PrimaryGoalSchema,
  participants: z.array(ParticipantSchema).min(1),
  featured_products: z.array(FeaturedProductSchema).min(1),
  target_audience: OptionalTextSchema,
  promotion_mechanisms: StringListSchema,
  must_cover_points: StringListSchema,
  style_tone: OptionalTextSchema,
  constraints: StringListSchema,
  additional_notes: OptionalTextSchema,
}).strict();

export type GeneratorInput = z.infer<typeof GeneratorInputSchema>;

export const SessionSummarySchema = z.object({
  summary_title: RequiredTextSchema,
  live_type: RequiredTextSchema,
  live_platform: RequiredTextSchema,
  total_duration_minutes: z.number().int().min(1),
  primary_goal: RequiredTextSchema,
  overall_strategy: RequiredTextSchema,
  rhythm_overview: RequiredTextSchema,
  key_product_order: StringListSchema,
  key_interaction_points: StringListSchema,
  pending_items: StringListSchema,
}).strict();

export type SessionSummary = z.infer<typeof SessionSummarySchema>;

export const RundownItemSchema = z.object({
  row_no: z.number().int().min(1),
  start_time: RequiredTextSchema,
  end_time: RequiredTextSchema,
  duration_minutes: z.number().int().min(0),
  segment_name: RequiredTextSchema,
  segment_goal: RequiredTextSchema,
  owner: RequiredTextSchema,
  script_direction: RequiredTextSchema,
  related_products: StringListSchema,
  selling_points: StringListSchema,
  interaction_nodes: StringListSchema,
  conversion_action: RequiredTextSchema,
  operation_notes: StringListSchema,
  remark: OptionalTextSchema,
  info_status: InfoStatusSchema,
}).strict();

export type RundownItem = z.infer<typeof RundownItemSchema>;

export const GeneratorOutputSchema = z.object({
  session_summary: SessionSummarySchema,
  rundown_items: z.array(RundownItemSchema).min(1),
}).strict();

export type GeneratorOutput = z.infer<typeof GeneratorOutputSchema>;

export const LIVE_TYPE_OPTIONS = [...LIVE_TYPE_VALUES];
export const LIVE_PLATFORM_OPTIONS = [...LIVE_PLATFORM_VALUES];
export const PRIMARY_GOAL_OPTIONS = [...PRIMARY_GOAL_VALUES];
export const PARTICIPANT_ROLE_OPTIONS = [...PARTICIPANT_ROLE_VALUES];
export const FEATURED_PRODUCT_ROLE_OPTIONS = [...FEATURED_PRODUCT_ROLE_VALUES];
