import test from "node:test";
import assert from "node:assert/strict";
import {
  cardExample,
  readConfig,
  example,
  skeleton,
  replyFor,
} from "../src/config.ts";
const parse = (data) => readConfig(JSON.stringify(data, null, 2), "custom");
test("无需模板或标题即可配置固定回复", () => {
  const { config } = parse({
    type: "custom",
    actions: [{ type: "fixed", label: "你好", reply: "早安" }],
  });
  assert.equal(replyFor(config.actions[0]), "早安");
});
test("随机回复只从当前按钮的候选项中选择", () => {
  const item = parse(example).config.actions[0];
  for (let i = 0; i < 50; i++) assert.ok(item.replies.includes(replyFor(item)));
});
test("初始骨架尚不能发布", () =>
  assert.match(parse(skeleton).error.message, /至少/));
test("重复的嵌套字段定位到第二处", () => {
  const { error } = readConfig(
    '{"type":"custom","actions":[{"label":"a",\n"label":"b"}]}',
    "custom",
  );
  assert.equal(error.line, 2);
  assert.match(error.message, /重复/);
});
for (const [name, patch, hint] of [
  ["拒绝脚本字段", { onClick: "run()" }, /onClick/],
  ["未知动作", { type: "script" }, /fixed/],
  ["空按钮", { label: " " }, /label/],
  ["空回复", { reply: " " }, /reply/],
  ["超长回复", { reply: "字".repeat(121) }, /reply/],
]) {
  test(name, () => {
    const { error } = parse({
      ...example,
      actions: [{ ...example.actions[1], ...patch }],
    });
    assert.match(error.message, hint);
    assert.ok(error.line > 4);
  });
}
test("随机候选项必须有内容", () => {
  for (const replies of [[], [" "], ["hi", 1], Array(13).fill("x")]) {
    assert.match(
      parse({ ...example, actions: [{ ...example.actions[0], replies }] }).error
        .message,
      /replies/,
    );
  }
});
test("过多按钮与跨模式输入被拦截", () => {
  assert.match(
    parse({ ...example, actions: Array(7).fill(example.actions[0]) }).error
      .message,
    /actions/,
  );
  assert.match(
    readConfig(JSON.stringify(example), "mood").error.message,
    /mood/,
  );
});

const banner = { type: "banner", title: "欢迎" };
const item = { title: "广东", category: "南方", reply: "你好" };
const grid = { type: "cardGrid", items: [item] };
test("双列列表无需 actions，多个模块顺序保留", () => {
  const blocks = [grid, banner, grid];
  assert.deepEqual(parse({ type: "custom", blocks }).config.blocks, blocks);
});
test("旧按钮与卡片示例均可独立或混合加载", () => {
  for (const config of [example, cardExample, { ...example, blocks: [grid] }])
    assert.deepEqual(parse(config).config, config);
});
for (const [desc, blocks, pattern] of [
  ["只有介绍时拦截发布", [banner], /至少/],
  ["空列表", [{ ...grid, items: [] }], /items/],
  [
    "缺失卡片回复",
    [banner, { ...grid, items: [item, { title: "缺失" }] }],
    /第2个模块.*第2张卡片.*reply/,
  ],
  ["拒绝未知模块", [{ type: "script" }], /banner/],
  [
    "禁止卡片脚本字段",
    [{ ...grid, items: [{ ...item, onClick: "run()" }] }],
    /onClick/,
  ],
  ["超出卡片数量限制", [{ ...grid, items: Array(25).fill(item) }], /24/],
  ["超出模块数量限制", Array(9).fill(grid), /8/],
  [
    "筛选分类不能全为空格",
    [{ ...grid, items: [{ ...item, category: " " }] }],
    /category/,
  ],
])
  test(desc, () =>
    assert.match(parse({ type: "custom", blocks }).error.message, pattern),
  );
