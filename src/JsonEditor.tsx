import { example, skeleton, cardExample, playable } from "./config";
import { useState, useLayoutEffect, useRef } from "react";
import { EditorView, Decoration, lineNumbers, keymap } from "@codemirror/view";
import { Compartment } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import {
  defaultHighlightStyle,
  syntaxHighlighting,
  bracketMatching,
} from "@codemirror/language";
import { useCreator } from "./creator";
import { CircleAlert, CircleCheck } from "lucide-react";

const choices = [
  ["基础骨架", skeleton],
  ["填入示例", example],
  ["卡片示例", cardExample],
] as const;
type Choice = (typeof choices)[number][0] | "恢复有效配置";
const skeletonText = JSON.stringify(skeleton, null, 2);

export default function JsonEditor() {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const marker = useRef(new Compartment());
  const { raw, jsonError: error, validConfig } = useCreator();
  const custom = validConfig.type === "custom";
  const waiting = custom && !playable(validConfig);
  const initialHint = waiting && raw === skeletonText;
  const current = error ? raw : JSON.stringify(validConfig, null, 2);
  const [target, setTarget] = useState<Choice>("恢复有效配置");
  const [showHelp, setShowHelp] = useState(false);
  function applyChoice(choice: typeof target) {
    const content =
      choices.find(([name]) => name === choice)?.[1] ?? validConfig;
    replace(JSON.stringify(content, null, 2));
  }
  function request(next: typeof target) {
    if ((next === "填入示例" || next === "卡片示例") && raw === skeletonText) {
      applyChoice(next);
      return;
    }
    setTarget(next);
    confirm.current?.showModal();
  }
  const confirm = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      doc: useCreator.getState().raw ?? "",
      extensions: [
        lineNumbers(),
        json(),
        syntaxHighlighting(defaultHighlightStyle),
        history(),
        bracketMatching(),
        EditorView.lineWrapping,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        marker.current.of([]),
        EditorView.contentAttributes.of({
          "aria-label": "玩法 JSON 配置",
          id: "jsonInput",
          spellcheck: "false",
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged)
            useCreator.getState().changeJson(update.state.doc.toString());
        }),
      ],
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    const editor = view.current!;
    const doc = editor.state.doc;
    const marks = [];
    if (error && !initialHint) {
      const pos = Math.min(doc.length, error.offset);
      const line = doc.lineAt(pos);
      marks.push(Decoration.line({ class: "bad-line" }).range(line.from));
      if (line.length) {
        const from = Math.min(pos, line.to - 1);
        marks.push(
          Decoration.mark({ class: "bad-char" }).range(from, from + 1),
        );
      }
    }
    editor.dispatch({
      effects: marker.current.reconfigure(
        EditorView.decorations.of(Decoration.set(marks, true)),
      ),
    });
  }, [error, initialHint]);
  function replace(text: string) {
    const editor = view.current!;
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: text },
    });
    editor.focus();
  }
  return (
    <div className={custom ? "json-area custom-editor" : "json-area"}>
      {custom && (
        <>
          <div className="custom-tools">
            {choices.map(([name, config]) => {
              const active = current === JSON.stringify(config, null, 2);
              return (
                <button
                  key={name}
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) request(name);
                  }}
                >
                  {name}
                </button>
              );
            })}
            <button
              aria-expanded={showHelp}
              onClick={() => setShowHelp(!showHelp)}
            >
              字段说明 {showHelp ? "−" : "+"}
            </button>
          </div>
          {showHelp && (
            <div className="field-help">
              <p>
                使用英文双引号，不支持注释或脚本。最外层 type 固定为 "custom"。
              </p>
              <p>
                可选字段 title（最多 30 字，留空沿用能力名称）、text（最多 120
                字）。
              </p>
              <p>
                actions 中放 1 至 6 个按钮，每个 label 为 1 至 18 字。固定回复用
                reply，随机回复用 replies 数组（1 至 12 条，每条最多 120 字）。
              </p>
              <p>
                也可省略 actions，使用 blocks 按顺序组合 1 至 8 个模块。banner
                需要 title，可加 text。cardGrid 固定双列，items 包含 1 至 24
                张卡片。
              </p>
              <p>
                每张卡片必填 title 和 reply，可选 subtitle 和
                category。同组卡片按 category
                自动生成筛选项。至少需要一个卡片列表或按钮。
              </p>
              <code>{'{"label":"问好","type":"fixed","reply":"你好！"}'}</code>
              <code>
                {'{"label":"选一个","type":"random","replies":["茶","咖啡"]}'}
              </code>
            </div>
          )}
        </>
      )}
      <div ref={host} className="codebox" />
      {initialHint ? (
        <p className="field-help">
          添加按钮或卡片列表，也可以选择上方示例开始试玩。
        </p>
      ) : error ? (
        <div className="json-warn" role="alert">
          <button
            onClick={() => {
              view.current?.dispatch({
                selection: { anchor: error.offset },
                scrollIntoView: true,
              });
              view.current?.focus();
            }}
          >
            <CircleAlert size={17} />第 {error.line} 行，第 {error.column} 列 ·{" "}
            {error.message}
          </button>
          {!waiting && (
            <button className="restore" onClick={() => request("恢复有效配置")}>
              恢复有效配置
            </button>
          )}
        </div>
      ) : (
        <div className="json-ok">
          <CircleCheck size={16} />
          配置有效，已同步预览
          <button
            className="ml-auto"
            onClick={() => replace(JSON.stringify(validConfig, null, 2))}
          >
            格式化
          </button>
        </div>
      )}
      <dialog ref={confirm} aria-labelledby="restore-title">
        <h2 id="restore-title">
          {target === "恢复有效配置"
            ? "恢复上次有效配置？"
            : target === "基础骨架"
              ? "重置为基础骨架？"
              : "填入示例并覆盖当前内容？"}
        </h2>
        <p>将替换当前编辑器内的内容，基础信息和唤醒词会保留。</p>
        <form method="dialog" className="flex justify-end gap-3">
          <button>取消</button>
          <button className="primary" onClick={() => applyChoice(target)}>
            {target === "恢复有效配置" ? "确认恢复" : "确认替换"}
          </button>
        </form>
      </dialog>
    </div>
  );
}
