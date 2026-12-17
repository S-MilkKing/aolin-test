import { optionIcon } from "../src/optionIcon.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { spinTarget, sectorPath } from "../src/wheelMath.ts";

for (let n = 2; n <= 12; n++) {
  test(n + " 个选项的所有起点与落点", () => {
    assert.doesNotMatch(sectorPath(n), /NaN|Infinity/);
    for (let from = 0; from < n; from++) {
      const current = (360 - (from * 360) / n) % 360;
      for (let to = 0; to < n; to++) {
        for (const ms of [500, 3000, 10000]) {
          const end = spinTarget(current, to, n, ms);
          assert.ok(end > current);
          const residual = (end + (to * 360) / n) / 360;
          assert.ok(Math.abs(residual - Math.round(residual)) < 1e-9);
        }
      }
    }
  });
}

test("西餐和带修饰词的菜名使用匹配图标", () => {
  assert.equal(optionIcon("西餐"), "🍽️");
  assert.equal(optionIcon("日式豚骨拉面"), "🍜");
  assert.equal(optionIcon("西餐牛排"), "🥩");
  assert.equal(optionIcon("双层汉堡"), "🍔");
});
test("未收录选项使用通用图标", () => {
  assert.equal(optionIcon("自己决定"), "🎁");
});
