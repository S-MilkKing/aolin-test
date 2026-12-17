import { create } from "zustand";
import { z } from "zod";
import { initial, categories, icons, colors, type BasicInfo } from "./model";

import {
  configSchema,
  configProblem,
  tones,
  skeleton,
  readConfig,
  type Config,
  type JsonIssue,
} from "./config";
const basic = z.object({
  cover: z
    .string()
    .max(800000)
    .regex(/^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+=*$/)
    .optional(),
  name: z.string().max(20),
  description: z.string().max(48),
  icon: z.enum(icons.map((i) => i[0])),
  category: z.enum(categories.map((c) => c.label)),
  color: z.enum(colors.map((c) => c[1])),
});
const schema = z.object({
  info: basic,
  trigger: z.string().max(60),
  config: configSchema,
});
export type Draft = z.infer<typeof schema>;
export type Kind = Draft["config"]["type"];
export const titles = {
  "food-wheel": "幸运转盘",
  mood: "心情胶囊",
  custom: "自定义 JSON",
};
export function preset(kind: Kind): Draft {
  if (kind === "custom")
    return {
      info: {
        name: "我的互动小站",
        description: "点开看看，选一个你感兴趣的内容。",
        icon: "⭐",
        category: "能力馆",
        color: "#ff7600",
      },
      trigger: "小奥，打开我的小世界",
      config: skeleton,
    };
  if (kind === "mood")
    return {
      info: {
        name: "心情胶囊",
        description: "选一个心情，听一句暖心的话。",
        icon: "❤️",
        category: "能力馆",
        color: "#ff6974",
      },
      trigger: "小奥，听我说说吧",
      config: {
        type: kind,
        tone: tones[0],
        greeting: "今天心情怎么样？",
        streaming: true,
      },
    };
  return {
    info: initial,
    trigger: "小奥，今晚吃什么？",
    config: {
      type: kind,
      options: ["拉面", "汉堡", "寿司", "炸鸡"],
      duration: 3000,
    },
  };
}
export function checks(
  { info, trigger, config }: Draft,
  jsonError: JsonIssue | null = null,
) {
  const wheel = config.type === "food-wheel";
  const problem = configProblem(config);
  return [
    {
      title: "能力名称",
      error: info.name.trim() ? "" : "请填写能力名称",
      field: "name",
      step: 0,
    },
    {
      title: "一句话简介",
      error: info.description.trim() ? "" : "请填写一句话简介",
      field: "description",
      step: 0,
    },
    { title: "分区、图标和主题色", error: "", field: "", step: 0 },
    {
      title: "自然语言唤醒词",
      error: trigger.trim() ? "" : "请填写唤醒词",
      field: "trigger",
      step: 1,
    },
    {
      title:
        config.type === "custom"
          ? "自定义交互与回复"
          : wheel
            ? "转盘选项"
            : "心情开场白",
      error: jsonError?.message ?? problem?.message ?? "",
      field: jsonError ? "jsonInput" : (problem?.field ?? ""),
      step: 1,
    },
  ];
}

const releaseSchema = z.object({
  version: z.number().int().positive(),
  publishedAt: z.iso.datetime(),
  draft: schema.refine((d) => checks(d).every((c) => !c.error)),
});
export type Release = z.infer<typeof releaseSchema>;
const key = "aolin.creator.v3";
function readLocal(name: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null");
  } catch {
    return null;
  }
}
function restore() {
  const data = z
    .object({ draft: z.unknown(), published: z.unknown() })
    .safeParse(readLocal(key));
  if (data.success) {
    const published = releaseSchema.safeParse(data.data.published).data ?? null;
    const saved = schema.safeParse(data.data.draft).data ?? published?.draft;
    if (saved) return { saved, published };
  }
  const previous = schema.safeParse(readLocal("aolin.creator.v2")).data;
  const legacy = basic.safeParse(readLocal("aolin.basic.v1")).data;
  return {
    saved:
      previous ?? (legacy ? { ...preset("food-wheel"), info: legacy } : null),
    published: null,
  };
}
export function sameDraft(a: Draft, b: Draft) {
  // Schema parsing normalizes object key order while preserving wheel option order.
  return (
    a === b ||
    JSON.stringify(schema.parse(a)) === JSON.stringify(schema.parse(b))
  );
}
interface Creator {
  published: Release | null;
  success: boolean;
  persist: (publish: boolean) => void;
  loadSnapshot: (source: "published" | "saved") => void;
  raw: string | null;
  jsonError: JsonIssue | null;
  validConfig: Config;
  changeJson: (text: string) => void;
  setAdvanced: (open: boolean) => void;
  draft: Draft;
  saved: Draft | null;
  failed: false | string;
  step: number;
  update: (patch: Partial<Draft>) => void;
  editInfo: (patch: Partial<BasicInfo>) => void;

  changeTemplate: (kind: Kind) => void;
  go: (step: number) => void;
}
function editorState(config: Config) {
  const raw = config.type === "custom" ? JSON.stringify(config, null, 2) : null;
  const parsed = raw ? readConfig(raw, config.type) : null;
  return {
    raw,
    jsonError: parsed && "error" in parsed ? parsed.error : null,
    validConfig: configProblem(config) ? preset(config.type).config : config,
  };
}
const { saved, published } = restore();
const start = saved ?? preset("food-wheel");
export const useCreator = create<Creator>((set, get) => ({
  draft: start,
  published,
  success: false,
  ...editorState(start.config),
  setAdvanced: (open) => {
    const { draft, changeJson } = get();
    if (open) changeJson(JSON.stringify(draft.config, null, 2));
    else set({ raw: null, jsonError: null });
  },
  changeJson: (raw) => {
    const { draft } = get();
    const result = readConfig(raw, draft.config.type);
    if ("error" in result) set({ raw, jsonError: result.error, failed: false });
    else
      set({
        raw,
        jsonError: null,
        failed: false,
        draft: { ...draft, config: result.config },
        validConfig: result.config,
      });
  },
  saved,
  failed: false,
  step: 0,
  update: (patch) =>
    set((s) => ({
      draft: { ...s.draft, ...patch },
      failed: false,
      ...(patch.config
        ? {
            raw: null,
            jsonError: null,
            validConfig: configProblem(patch.config)
              ? s.validConfig
              : patch.config,
          }
        : {}),
    })),
  editInfo: (patch) =>
    get().update({ info: { ...get().draft.info, ...patch } }),
  persist: (publish) => {
    const { draft, jsonError, published, step, success } = get();
    if (jsonError || success) return;
    const parsed = schema.safeParse(draft);
    if (!parsed.success) return;
    if (publish && (step !== 2 || checks(parsed.data).some((c) => c.error)))
      return;
    const next = publish
      ? {
          version: (published?.version ?? 0) + 1,
          publishedAt: new Date().toISOString(),
          draft: parsed.data,
        }
      : published;
    try {
      // Commit both snapshots together. A failed write must not change the displayed version.
      const current = readLocal(key);
      const latest = z
        .object({ published: releaseSchema.nullable() })
        .safeParse(current);
      if (
        latest.success &&
        JSON.stringify(latest.data.published) !== JSON.stringify(published)
      ) {
        set({ failed: "其他页面已更新发布版本，请刷新后再保存。" });
        return;
      }
      localStorage.setItem(
        key,
        JSON.stringify({ draft: parsed.data, published: next }),
      );
      set({
        saved: parsed.data,
        published: next,
        success: publish,
        failed: false,
      });
    } catch {
      set({
        failed: publish
          ? "发布失败，请检查浏览器存储空间后重试。"
          : "保存失败，请检查浏览器存储空间后重试。",
      });
    }
  },
  loadSnapshot: (source) => {
    const { saved, published } = get();
    const draft = source === "published" ? published?.draft : saved;
    if (!draft) return;
    set({
      draft,
      ...editorState(draft.config),
      success: false,
      step: 0,
      failed: false,
    });
  },
  changeTemplate: (kind) => {
    const { info, config } = get().draft;
    const next = preset(kind);
    const defaults = preset(config.type).info;
    // Only replace the untouched example as a whole. Preserve user-entered details.
    if (
      Object.keys(defaults).some(
        (k) => info[k as keyof BasicInfo] !== defaults[k as keyof BasicInfo],
      )
    )
      next.info = info;
    else if (info.cover) next.info.cover = info.cover;
    set({ draft: next, ...editorState(next.config), failed: false });
  },
  go: (step) => set({ step, success: false }),
}));
export function isDirty({ draft, saved, jsonError }: Creator) {
  if (jsonError) return true;
  return !sameDraft(draft, saved ?? preset("food-wheel"));
}
