import { Versions, PublishReview, Published } from "./Publication";
import { createRoot } from "react-dom/client";
import { StrictMode, useState, useRef } from "react";
import { CircleCheck, RotateCcw, ArrowRight, Check } from "lucide-react";
import { categories, colors, icons } from "./model";
import { CoverPicker } from "./CoverPicker";
import { Preview } from "./Preview";
import "./style.css";

import {
  checks,
  isDirty,
  preset,
  titles,
  useCreator,
  type Kind,
} from "./creator";
import { Gameplay } from "./Gameplay";

function BasicFields() {
  const info = useCreator((s) => s.draft.info);
  const update = useCreator((s) => s.editInfo);
  return (
    <>
      <div className="identity">
        <div className="identity-fields">
          {(["name", "description"] as const).map((key) => (
            <label key={key}>
              {key === "name" ? "能力名称" : "一句话简介"}
              <input
                id={key}
                maxLength={key === "name" ? 20 : 48}
                value={info[key]}
                onChange={(e) => update({ [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <CoverPicker />
      </div>
      <fieldset>
        <legend>所属分区</legend>
        <div className="grid grid-cols-3 gap-3">
          {categories.map(({ label, Icon }) => (
            <button
              key={label}
              className="category choice"
              aria-pressed={info.category === label}
              onClick={() => update({ category: label })}
            >
              <Icon size={30} />
              {label}
              <Tick />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>能力图标</legend>
        <div className="grid grid-cols-6 gap-3">
          {icons.map(([symbol, name, Glyph]) => (
            <button
              key={symbol}
              aria-label={name}
              className="symbol choice"
              title={name}
              style={{
                color: info.color,
                background: info.color + (info.icon === symbol ? "32" : "13"),
                ...(info.icon === symbol
                  ? {
                      borderColor: info.color,
                      boxShadow: "inset 0 0 0 1px " + info.color,
                    }
                  : {}),
              }}
              aria-pressed={info.icon === symbol}
              onClick={() => update({ icon: symbol })}
            >
              <span className="glyph">
                <Glyph size={23} strokeWidth={2.5} />
              </span>
              <Tick />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>主题色</legend>
        <div className="flex gap-4">
          {colors.map(([name, color]) => (
            <button
              key={color}
              className="swatch"
              style={{ background: color, outlineColor: color }}
              aria-pressed={info.color === color}
              aria-label={name}
              onClick={() => update({ color })}
            >
              {info.color === color && <Check strokeWidth={3} />}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
function Tick() {
  return (
    <span className="tick">
      <Check size={14} strokeWidth={3} />
    </span>
  );
}

function App() {
  const state = useCreator();
  const {
    draft,
    step,
    go,
    saved,
    failed,
    persist,
    success,
    published,
    changeTemplate,
    update,
  } = state;
  const dirty = isDirty(state);
  const [pending, setPending] = useState<Kind | "reset">("reset");
  const [invalid, setInvalid] = useState(false);
  const [selectedField, setSelectedField] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<{ play: () => void }>(null);
  const report = checks(draft, state.jsonError);
  const errors = report.filter((c) => c.error);
  const issue = invalid
    ? (errors.find((c) => c.step === step && c.field === selectedField) ??
      errors.find((c) => c.step === step))
    : null;
  function navigate(to: number, field?: string) {
    const problem = to > step ? errors.find((c) => c.step < to) : undefined;
    setInvalid(!!problem || !!field);
    go(problem?.step ?? to);
    const target = problem?.field ?? field;
    setSelectedField(target);
    requestAnimationFrame(() => {
      if (target) {
        const el = document.getElementById(target);
        el?.focus();
        el?.scrollIntoView({ block: "nearest" });
      } else
        document.querySelector(".editor")?.scrollIntoView({ block: "nearest" });
    });
  }
  function ask(next: Kind | "reset") {
    if (next === draft.config.type) return;
    if (next !== "reset" && !dirty) {
      changeTemplate(next);
      setInvalid(false);
      return;
    }
    setPending(next);
    dialog.current?.showModal();
  }
  function confirm() {
    if (pending === "reset") {
      update(preset("food-wheel"));
      go(0);
    } else changeTemplate(pending);
    setInvalid(false);
  }
  const status = success
    ? "已发布"
    : failed
      ? "保存失败"
      : dirty
        ? "有未保存的修改"
        : saved
          ? "草稿已保存"
          : "示例草稿";
  return (
    <>
      <header className="flex items-center">
        <span className="planet" aria-hidden="true" />
        <strong>小小世界</strong>
        <span className="brand">创作者发布台</span>
        <span className="ml-auto flex items-center gap-2 status" role="status">
          {!failed && !dirty && saved && (
            <CircleCheck color="green" size={18} />
          )}
          {status}
        </span>
        <Versions restored={() => setInvalid(false)} />
        {!success && (
          <button
            disabled={!!state.jsonError}
            title={state.jsonError ? "修复 JSON 后即可保存" : undefined}
            onClick={() => persist(false)}
          >
            保存草稿
          </button>
        )}
      </header>
      <main>
        <section className="editor surface" data-invalid={issue?.field}>
          <h1>创建能力</h1>
          <ol className="steps flex items-center">
            {["基础信息", "玩法配置", "发布检查"].map((label, i) => (
              <li key={label} className={i <= step ? "active" : ""}>
                <button
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => {
                    if (i === 2 && !state.jsonError) {
                      setInvalid(false);
                      go(2);
                    } else navigate(i);
                  }}
                >
                  <b>
                    {i < step && !errors.some((c) => c.step === i) ? (
                      <Check size={17} />
                    ) : (
                      i + 1
                    )}
                  </b>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          {success && published ? (
            <Published
              release={published}
              edit={() => navigate(0)}
              play={() => preview.current?.play()}
            />
          ) : step === 0 ? (
            <BasicFields />
          ) : step === 1 ? (
            <Gameplay choose={ask} />
          ) : (
            <PublishReview report={report} navigate={navigate} />
          )}
          {issue && issue.field !== "jsonInput" && (
            <p role="alert" className="error">
              {issue.error}
            </p>
          )}
          {failed && (
            <p className="error" role="alert">
              {failed}
            </p>
          )}
          {!success && (
            <footer className="flex items-center">
              <button onClick={() => ask("reset")}>
                <RotateCcw size={18} />
                重置
              </button>
              <div className="ml-auto flex gap-2">
                {step > 0 && (
                  <button onClick={() => navigate(step - 1)}>上一步</button>
                )}
                {step < 2 ? (
                  <button
                    disabled={step === 1 && !!state.jsonError}
                    className="primary"
                    onClick={() => navigate(step + 1)}
                  >
                    下一步
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <button
                    className="primary"
                    disabled={errors.length > 0}
                    onClick={() => persist(true)}
                  >
                    确认发布
                  </button>
                )}
              </div>
            </footer>
          )}
        </section>
        <Preview ref={preview} info={draft.info} />
      </main>
      <dialog ref={dialog} aria-labelledby="question">
        <h2 id="question">
          {pending === "reset"
            ? "重置全部内容？"
            : "切换到「" + titles[pending] + "」？"}
        </h2>
        <p>
          {pending === "reset"
            ? "将恢复示例内容，已保存的草稿不会被覆盖。"
            : "切换后会替换唤醒词和玩法配置，已编辑的基础信息会保留。"}
        </p>
        <form method="dialog" className="flex justify-end gap-3">
          <button>取消</button>
          <button className="primary" onClick={confirm}>
            {pending === "reset" ? "确认重置" : "放弃修改并切换"}
          </button>
        </form>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
