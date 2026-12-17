import test from "node:test";
import assert from "node:assert/strict";
import { streamReply, moods, replies } from "../src/moodStream.ts";

test("每种语气覆盖全部心情，支持再听一句", () => {
  for (const tone of Object.values(replies)) {
    for (const id of Object.keys(moods)) assert.ok(new Set(tone[id]).size >= 2);
  }
});
test("逐字输出不拆开 Unicode 字符，完成只上报一次", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const seen = [];
  streamReply(
    "好😊呀",
    new AbortController().signal,
    (s) => seen.push(s),
    () => seen.push("done"),
    10,
  );
  t.mock.timers.tick(10);
  t.mock.timers.tick(10);
  t.mock.timers.tick(100);
  assert.deepEqual(seen, ["好", "好😊", "好😊呀", "done"]);
});
test("中断后旧任务不再输出或完成", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const a = new AbortController(),
    b = new AbortController();
  const seen = [];
  streamReply(
    "旧消息",
    a.signal,
    (s) => seen.push(s),
    () => seen.push("old"),
    10,
  );
  a.abort();
  streamReply(
    "新话",
    b.signal,
    (s) => seen.push(s),
    () => seen.push("new"),
    10,
  );
  t.mock.timers.tick(100);
  assert.deepEqual(seen, ["旧", "新", "新话", "new"]);
});
test("已经取消的任务不会开始", () => {
  const a = new AbortController();
  a.abort();
  streamReply(
    "旧消息",
    a.signal,
    () => assert.fail(),
    () => assert.fail(),
  );
});
