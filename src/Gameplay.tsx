import { lazy, Suspense } from "react";
import { tones } from "./config";
const JsonEditor = lazy(() => import("./JsonEditor"));
import { Check, Plus, X, ArrowUp, ArrowDown } from "lucide-react";
import { titles, useCreator, type Kind } from "./creator";
import { covers } from "./model";

export function Gameplay({ choose }: { choose: (kind: Kind) => void }) {
  const {
    draft: { trigger, config },
    update,
    raw,
    setAdvanced,
    jsonError,
  } = useCreator();
  function setOptions(options: string[]) {
    if (config.type === "food-wheel")
      update({ config: { ...config, options } });
  }
  return (
    <div className="gameplay">
      <label>
        自然语言唤醒词
        <input
          id="trigger"
          maxLength={60}
          value={trigger}
          placeholder="例如：小奥，今晚吃什么？"
          onChange={(e) => update({ trigger: e.target.value })}
        />
      </label>
      <div className="creation" role="group" aria-label="选择创建方式">
        <strong>选择创建方式</strong>
        <button
          aria-pressed={config.type !== "custom"}
          onClick={() => {
            if (config.type === "custom") choose("food-wheel");
          }}
        >
          使用模板
        </button>
        <button
          aria-pressed={config.type === "custom"}
          onClick={() => choose("custom")}
        >
          自定义 JSON · 进阶
        </button>
      </div>
      {config.type !== "custom" && (
        <>
          <fieldset>
            <legend>选择预设模板</legend>
            <div className="grid grid-cols-2 gap-3">
              {(["food-wheel", "mood"] as const).map((kind) => (
                <button
                  className="choice template"
                  key={kind}
                  aria-pressed={config.type === kind}
                  onClick={() => choose(kind)}
                >
                  <img
                    src={covers[kind]}
                    alt=""
                  />
                  <span>
                    {titles[kind]}
                    <small>
                      {config.type === kind ? "已选择" : "一键填入"}
                    </small>
                  </span>
                  <span className="tick">
                    <Check size={14} />
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="modes">
            <button
              aria-pressed={raw === null}
              disabled={!!jsonError}
              title={jsonError ? "请先修复错误或恢复有效配置" : undefined}
              onClick={() => setAdvanced(false)}
            >
              可视化配置
            </button>
            <button
              aria-pressed={raw !== null}
              onClick={() => {
                if (raw === null) setAdvanced(true);
              }}
            >
              JSON 编辑
            </button>
          </div>
        </>
      )}
      {raw !== null || config.type === "custom" ? (
        <Suspense fallback={<p>正在加载编辑器…</p>}>
          <JsonEditor key={config.type} />
        </Suspense>
      ) : config.type === "food-wheel" ? (
        <fieldset>
          <legend>
            转盘选项 <small>{config.options.length} / 12</small>
          </legend>
          <div className="options">
            {config.options.map((text, i) => {
              const move = (delta: number) => {
                const values = [...config.options];
                values.splice(i + delta, 0, ...values.splice(i, 1));
                setOptions(values);
              };
              return (
                <div key={i} className="option flex items-center gap-2">
                  <span>{i + 1}</span>
                  <input
                    id={"option" + i}
                    aria-label={"选项" + (i + 1)}
                    maxLength={20}
                    value={text}
                    placeholder="输入选项"
                    onChange={(e) =>
                      setOptions(
                        config.options.map((v, j) =>
                          i === j ? e.target.value : v,
                        ),
                      )
                    }
                  />
                  <button
                    aria-label={"上移选项" + (i + 1)}
                    disabled={!i}
                    onClick={() => move(-1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    aria-label={"下移选项" + (i + 1)}
                    disabled={i === config.options.length - 1}
                    onClick={() => move(1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    aria-label={"删除选项" + (i + 1)}
                    disabled={config.options.length === 1}
                    onClick={() =>
                      setOptions(config.options.filter((_, j) => j !== i))
                    }
                  >
                    <X size={18} />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            id="add"
            disabled={config.options.length >= 12}
            className="add"
            onClick={() => {
              setOptions([...config.options, ""]);
              requestAnimationFrame(() =>
                document
                  .getElementById("option" + config.options.length)
                  ?.focus(),
              );
            }}
          >
            <Plus size={18} />
            添加选项
          </button>
        </fieldset>
      ) : (
        <>
          <fieldset>
            <legend>回复语气</legend>
            <div className="grid grid-cols-3 gap-2">
              {tones.map((tone) => (
                <button
                  key={tone}
                  className="choice tone"
                  aria-pressed={config.tone === tone}
                  onClick={() => update({ config: { ...config, tone } })}
                >
                  {tone}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            开场白
            <input
              id="greeting"
              value={config.greeting}
              maxLength={48}
              onChange={(e) =>
                update({ config: { ...config, greeting: e.target.value } })
              }
            />
          </label>
          <button
            role="switch"
            aria-checked={config.streaming}
            onClick={() =>
              update({ config: { ...config, streaming: !config.streaming } })
            }
          >
            <span className="switch" />
            逐字显示回复
          </button>
        </>
      )}
    </div>
  );
}
