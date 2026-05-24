import { z } from "zod";

export const CONFUSION_OPTIONS = [
  "direction",
  "relationship",
  "money",
  "identity",
] as const;

export const DREAM_LOCATION_OPTIONS = [
  "city",
  "coast",
  "mountains",
  "unsure",
] as const;

export const PEAK_ARRIVAL_OPTIONS = ["yes", "unsure", "no"] as const;

export const SurveyInputSchema = z.object({
  /** 目前最大的困惑 */
  biggestConfusion: z.enum(CONFUSION_OPTIONS),
  /** 梦想中的生活发生在哪里 */
  dreamLocation: z.enum(DREAM_LOCATION_OPTIONS),
  /** 觉得自己一直被误解的地方 */
  misunderstoodAbout: z.string().min(1).max(500),
  /** 最害怕的事 */
  biggestFear: z.string().min(1).max(500),
  /** 你认为自己的巅峰还没到来吗 */
  peakStillAhead: z.enum(PEAK_ARRIVAL_OPTIONS),
});

export type SurveyInput = z.infer<typeof SurveyInputSchema>;

export const CONFUSION_LABELS: Record<(typeof CONFUSION_OPTIONS)[number], string> = {
  direction: "方向",
  relationship: "关系",
  money: "钱",
  identity: "身份认同",
};

export const DREAM_LOCATION_LABELS: Record<(typeof DREAM_LOCATION_OPTIONS)[number], string> = {
  city: "城市",
  coast: "海边",
  mountains: "山野",
  unsure: "不确定",
};

export const PEAK_ARRIVAL_LABELS: Record<(typeof PEAK_ARRIVAL_OPTIONS)[number], string> = {
  yes: "是",
  unsure: "不确定",
  no: "不知道",
};

export function defaultSurvey(): SurveyInput {
  return {
    biggestConfusion: "direction",
    dreamLocation: "city",
    misunderstoodAbout: "以为我很冷，其实只是在想事情",
    biggestFear: "一辈子没有真正属于过自己的作品",
    peakStillAhead: "yes",
  };
}
