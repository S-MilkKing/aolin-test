import test from "node:test";
import assert from "node:assert/strict";
import { readConfig } from "../src/config.ts";

const wheel = { type: "food-wheel", options: ["面", "饭"] };
const mood = {
  type: "mood",
  tone: "安静倾听",
  greeting: "你好",
  streaming: false,
};
test("P2 转盘数据补齐默认时长", () => {
  assert.deepEqual(readConfig(JSON.stringify(wheel), wheel.type).config, {
    ...wheel,
    duration: 3000,
  });
});
test("心情配置保留关闭状态", () => {
  assert.deepEqual(readConfig(JSON.stringify(mood), mood.type).config, mood);
});
test("逗号定位在上一行末尾", () => {
  const { error } = readConfig(
    `{
  "type": "food-wheel"
  "options": ["a","b"]
}`,
    wheel.type,
  );
  assert.equal(error.line, 2);
  assert.equal(error.column, 23);
  assert.match(error.message, /逗号/);
});
for (const [name, data, pattern] of [
  ["空文本", "", /请填写/],
  ["注释", "{/*x*/}", /注释/],
  ["重复字段", '{"type":"food-wheel","type":"mood"}', /重复/],
  ["拼错字段", { type: "food-wheel", items: [] }, /items/],
  ["缺少字段", { type: "food-wheel" }, /缺少必要字段/],
  ["单选项", { ...wheel, options: ["a"] }, /至少/],
  ["空白项", { ...wheel, options: ["a", " "] }, /第2个/],
  ["时长上限", { ...wheel, duration: 10001 }, /duration/],
  ["非文本项", { ...wheel, options: [1, 2] }, /第1个/],
  ["错误语气", { ...mood, tone: "未知" }, /tone/],
  ["错误开关", { ...mood, streaming: "false" }, /streaming/],
  ["空白开场白", { ...mood, greeting: "  " }, /开场白/],
]) {
  test(name, () => {
    const result = readConfig(
      typeof data === "string" ? data : JSON.stringify(data),
      data.type ?? wheel.type,
    );
    assert.match(result.error.message, pattern);
  });
}
