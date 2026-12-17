import { z } from "zod";
import {
  parseTree,
  findNodeAtLocation,
  ParseErrorCode,
  type ParseError,
  type Node,
} from "jsonc-parser";

export const tones = ["温柔陪伴", "轻松幽默", "安静倾听"] as const;
const label = z.string().trim().min(1).max(18);
const reply = z.string().trim().min(1).max(120);
const action = z.discriminatedUnion("type", [
  z.strictObject({ label, type: z.literal("fixed"), reply }),
  z.strictObject({
    label,
    type: z.literal("random"),
    replies: z.array(reply).min(1).max(12),
  }),
]);
const blockTitle = z.string().trim().min(1).max(30);
const block = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("banner"),
    title: blockTitle,
    text: z.string().max(120).optional(),
  }),
  z.strictObject({
    type: z.literal("cardGrid"),
    title: blockTitle.optional(),
    columns: z.literal(2).optional(),
    items: z
      .array(
        z.strictObject({
          title: blockTitle,
          subtitle: z.string().max(48).optional(),
          category: z.string().trim().min(1).max(12).optional(),
          reply,
        }),
      )
      .min(1)
      .max(24),
  }),
]);
export type Block = z.infer<typeof block>;
export const configSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("custom"),
    title: z.string().max(30).optional(),
    text: z.string().max(120).optional(),
    actions: z.array(action).max(6).default([]),
    blocks: z.array(block).min(1).max(8).optional(),
  }),
  z.strictObject({
    type: z.literal("food-wheel"),
    options: z.array(z.string().max(20)).min(1).max(12),
    duration: z.number().int().min(500).max(10000).default(3000),
  }),
  z.strictObject({
    type: z.literal("mood"),
    tone: z.enum(tones),
    greeting: z.string().max(48),
    streaming: z.boolean(),
  }),
]);
export type Config = z.infer<typeof configSchema>;
export type CustomConfig = Extract<Config, { type: "custom" }>;
export const skeleton: CustomConfig = {
  type: "custom",
  title: "",
  text: "",
  actions: [],
};
export const example: CustomConfig = {
  type: "custom",
  title: "每日幸运签",
  text: "抽一张签，看看今天的小幸运。",
  actions: [
    {
      label: "抽签",
      type: "random",
      replies: [
        "好事将近，记得留意身边的小惊喜。",
        "今天适合迈出第一步。",
        "一路顺风，去见想见的人吧！",
      ],
    },
    { label: "送我一句鼓励", type: "fixed", reply: "慢慢来，你已经走了很远。" },
  ],
};
export const cardExample: CustomConfig = {
  type: "custom",
  title: "方言小课堂",
  actions: [],
  blocks: [
    {
      type: "banner",
      title: "一句话，听出家乡味",
      text: "选个地区，学一句当地的问候。",
    },
    {
      type: "cardGrid",
      title: "今天学哪一句？",
      columns: 2,
      items: [
        {
          title: "粤语",
          subtitle: "广东 · 广州",
          category: "南方",
          reply: "食咗饭未呀？（吃过饭了吗？）",
        },
        {
          title: "四川话",
          subtitle: "四川 · 成都",
          category: "南方",
          reply: "今天过得巴适不？（今天过得好吗？）",
        },
        {
          title: "东北话",
          subtitle: "辽宁 · 沈阳",
          category: "北方",
          reply: "你搁哪儿呢？（你在哪儿呢？）",
        },
        {
          title: "上海话",
          subtitle: "上海 · 市区",
          category: "南方",
          reply: "侬好呀！（你好呀！）",
        },
        {
          title: "北京话",
          subtitle: "北京 · 城区",
          category: "北方",
          reply: "吃了么您？（吃饭了吗？）",
        },
        {
          title: "闽南话",
          subtitle: "福建 · 厦门",
          category: "南方",
          reply: "汝好！（你好！）",
        },
      ],
    },
  ],
};
export function playable(config: CustomConfig) {
  return (
    config.actions.length > 0 ||
    !!config.blocks?.some((b) => b.type === "cardGrid")
  );
}
export function replyFor(item: CustomConfig["actions"][number]) {
  return item.type === "fixed"
    ? item.reply
    : item.replies[Math.floor(Math.random() * item.replies.length)];
}
export function configProblem(config: Config) {
  if (config.type === "custom")
    return playable(config)
      ? null
      : {
          message: "请至少添加一个按钮或一个 cardGrid 卡片列表",
          field: "jsonInput",
          path: [config.blocks ? "blocks" : "actions"],
        };
  if (config.type === "mood")
    return config.greeting.trim()
      ? null
      : { message: "请填写开场白", field: "greeting", path: ["greeting"] };
  const empty = config.options.findIndex((item) => !item.trim());
  if (empty >= 0)
    return {
      message: "请填写第" + (empty + 1) + "个选项",
      field: "option" + empty,
      path: ["options", empty],
    };
  return config.options.length < 2
    ? { message: "请至少添加两个选项", field: "add", path: ["options"] }
    : null;
}

const syntax: Partial<Record<ParseErrorCode, string>> = {
  [ParseErrorCode.InvalidSymbol]: "无法识别该内容，请检查英文标点或双引号",
  [ParseErrorCode.InvalidNumberFormat]: "数字格式不正确",
  [ParseErrorCode.PropertyNameExpected]:
    "请输入双引号包围的字段名，末项后不要加逗号",
  [ParseErrorCode.ValueExpected]: "缺少值，请检查冒号或逗号后的内容",
  [ParseErrorCode.ColonExpected]: "字段名后缺少英文冒号 :",
  [ParseErrorCode.CommaExpected]: "缺少英文逗号 ,",
  [ParseErrorCode.CloseBraceExpected]: "缺少右花括号 }",
  [ParseErrorCode.CloseBracketExpected]: "缺少右方括号 ]",
  [ParseErrorCode.EndOfFileExpected]: "配置末尾有多余内容",
  [ParseErrorCode.InvalidCommentToken]: "JSON 中不能使用注释",
  [ParseErrorCode.UnexpectedEndOfString]: "字符串缺少结束双引号",
  [ParseErrorCode.InvalidEscapeCharacter]: "请检查反斜杠后的转义字符",
  [ParseErrorCode.InvalidUnicode]: "Unicode 转义格式错误",
  [ParseErrorCode.UnexpectedEndOfNumber]: "数字尚未写完整",
  [ParseErrorCode.InvalidCharacter]: "请检查无效字符",
};
export type JsonIssue = {
  offset: number;
  line: number;
  column: number;
  message: string;
};
export function readConfig(
  text: string,
  kind: Config["type"],
): { error: JsonIssue } | { config: Config } {
  function fail(offset: number, message: string) {
    const prefix = text.slice(0, offset);
    return {
      error: {
        offset,
        line: prefix.split("\n").length,
        column: offset - prefix.lastIndexOf("\n"),
        message,
      },
    };
  }
  if (!text.trim())
    return fail(
      0,
      kind === "custom"
        ? "请填写玩法配置，或点击「填入示例」"
        : "请填写玩法配置，或恢复上次有效配置",
    );
  try {
    const errors: ParseError[] = [];
    const root = parseTree(text, errors, {
      disallowComments: true,
      allowTrailingComma: false,
    });
    const issue = errors[0];
    if (issue) {
      const pos =
        issue.error === ParseErrorCode.CommaExpected
          ? text.slice(0, issue.offset).trimEnd().length
          : issue.offset;
      return fail(pos, syntax[issue.error] ?? "请检查 JSON 语法");
    }
    if (!root || root.type !== "object")
      return fail(root?.offset ?? 0, "配置必须是用 { } 包围的对象");
    function duplicate(
      node: Node,
    ): { offset: number; key: string } | undefined {
      const seen = new Set<string>();
      for (const child of node.children ?? []) {
        if (child.type === "property") {
          const key = child.children![0].value;
          if (seen.has(key)) return { offset: child.offset, key };
          seen.add(key);
        }
        const nested = duplicate(child);
        if (nested) return nested;
      }
    }
    const repeated = duplicate(root);
    if (repeated) return fail(repeated.offset, "字段重复：" + repeated.key);
    const at = (path: (string | number)[]) =>
      findNodeAtLocation(root, path)?.offset ?? root.offset;
    const data = JSON.parse(text);
    if (data.type !== kind)
      return fail(
        at(["type"]),
        "type 必须为 " + kind + "，如需切换请使用上方模板",
      );
    const parsed = configSchema.safeParse(data);
    if (!parsed.success) {
      const problem =
        parsed.error.issues.find((i) => i.code === "unrecognized_keys") ??
        parsed.error.issues[0];
      const path = problem.path as (string | number)[];
      if (problem.code === "unrecognized_keys") {
        const name = problem.keys[0];
        return fail(
          findNodeAtLocation(root, [...path, name])?.parent?.offset ?? 0,
          "无法识别字段：" + name,
        );
      }
      const [field, index] = problem.path;
      if (typeof field === "string" && !Object.hasOwn(data, field))
        return fail(root.offset, "缺少必要字段：" + field);
      if (kind === "custom") {
        if (field === "blocks") {
          const hints: Record<string, string> = {
            blocks: "blocks 应包含 1 至 8 个模块",
            type: "type 只支持 banner 或 cardGrid",
            title: "title 请填写 1 至 30 字的标题",
            text: "text 应为 120 字以内的介绍",
            columns: "columns 只支持双列布局，请填写数字 2",
            items: "items 应包含 1 至 24 张卡片",
            subtitle: "subtitle 应为 48 字以内的文本",
            category: "category 请填写 1 至 12 字的分类",
            reply: "reply 请填写 1 至 120 字的回复",
          };
          const item = path[3];
          const key = String(path.at(-1));
          const prefix =
            (typeof index === "number"
              ? "第" + (index + 1) + "个模块 · "
              : "") +
            (typeof item === "number" ? "第" + (item + 1) + "张卡片 · " : "");
          const node =
            findNodeAtLocation(root, path) ??
            findNodeAtLocation(root, path.slice(0, -1));
          return fail(
            node?.offset ?? 0,
            prefix + (hints[key] ?? "请填写 JSON 对象"),
          );
        }
        const hints: Record<string, string> = {
          title: "title 应为 30 字以内的文本",
          text: "text 应为 120 字以内的文本",
          actions: "actions 应为 1 至 6 个按钮组成的数组",
          type: "type 应为 fixed 或 random",
          label: "label 请填写 1 至 18 字的按钮名称",
          reply: "reply 请填写 1 至 120 字的固定回复",
          replies: "replies 应包含 1 至 12 条回复，每条 1 至 120 字",
        };
        const key = String(path[2] ?? field);
        const prefix =
          typeof index === "number" ? "第" + (index + 1) + "个按钮 · " : "";
        const pos =
          findNodeAtLocation(root, path) ??
          findNodeAtLocation(root, path.slice(0, -1));
        return fail(
          pos?.offset ?? 0,
          prefix + (hints[key] ?? "请检查按钮格式"),
        );
      }
      const hints: Record<string, string> = {
        options: "options 应包含 2 至 12 个文本选项",
        duration: "duration 应为 500 至 10000 之间的整数（毫秒）",
        greeting: "greeting 应为 48 字以内的开场白",
        tone: "tone 可选：" + tones.join("、"),
        streaming: "streaming 只能填写 true 或 false",
      };
      if (typeof index === "number")
        return fail(
          at(["options", index]),
          "第" + (index + 1) + "个选项应为 20 字以内的文本",
        );
      return fail(
        at([String(field)]),
        hints[String(field)] ?? "请检查字段格式",
      );
    }
    const problem = configProblem(parsed.data);
    return problem
      ? fail(at(problem.path), problem.message)
      : { config: parsed.data };
  } catch {
    return fail(0, "无法解析配置，请检查嵌套层级与 JSON 格式");
  }
}
