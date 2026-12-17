import test from "node:test";
import assert from "node:assert/strict";
import { useEvents } from "../src/events.ts";

test("重试记录有时间戳，最近事件优先，清空后不保留旧记录", () => {
  const { emit, clear } = useEvents.getState();
  clear();
  for (const name of ["loadError", "retry", "loadSuccess"]) emit(name, "mood");
  const { logs } = useEvents.getState();
  assert.deepEqual(
    logs.map((log) => log.name),
    ["loadSuccess", "retry", "loadError"],
  );
  assert.ok(
    logs.every(
      (log) => /^\d{2}:\d{2}:\d{2}$/.test(log.time) && log.value === "mood",
    ),
  );
  clear();
  assert.equal(useEvents.getState().logs.length, 0);
});

test("连续上报时只保留最近 100 条，同秒事件也有明确顺序", () => {
  const { emit, clear } = useEvents.getState();
  clear();
  for (let i = 1; i <= 125; i++) emit("wheelResult", String(i));
  const { logs } = useEvents.getState();
  assert.equal(logs.length, 100);
  assert.equal(logs[0].value, "125");
  assert.equal(logs.at(-1).value, "26");
  assert.ok(logs.every((event, index) => event.id === 125 - index));
  clear();
});
