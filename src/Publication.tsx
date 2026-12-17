import { iconFor } from "./model";
import { useRef, useState } from "react";
import { CircleCheck, CircleX, Check, Play, History, X } from "lucide-react";
import {
  checks,
  titles,
  useCreator,
  isDirty,
  sameDraft,
  type Release,
  type Draft,
} from "./creator";
import "./publication.css";

function formatTime(release: Release) {
  return new Date(release.publishedAt).toLocaleString("zh-CN", {
    hour12: false,
  });
}
function Summary({ draft }: { draft: Draft }) {
  const Glyph = iconFor(draft.info.icon);
  return (
    <div className="summary">
      <span style={{ background: draft.info.color + "20" }}>
        <Glyph color={draft.info.color} size={28} />
      </span>
      <div>
        <strong>{draft.info.name.trim() || "未命名能力"}</strong>
        <p>
          {draft.info.category} · {titles[draft.config.type]}
        </p>
      </div>
    </div>
  );
}
export function Versions({ restored }: { restored: () => void }) {
  const state = useCreator();
  const { draft, saved, published, loadSnapshot } = state;
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<"saved" | "published" | null>(null);
  function load(source: "saved" | "published") {
    if (!pending && isDirty(state)) {
      setPending(source);
      return;
    }
    loadSnapshot(source);
    restored();
    dialog.current?.close();
  }
  if (!saved && !published) return null;
  return (
    <>
      <button
        className="versions"
        title="本地版本"
        aria-label="本地版本"
        onClick={() => {
          setPending(null);
          dialog.current?.showModal();
        }}
      >
        <History size={17} />
        <span>本地版本</span>
      </button>
      <dialog
        ref={dialog}
        className="versions-dialog"
        aria-labelledby="versions-title"
      >
        <div className="flex justify-between items-center">
          <h2 id="versions-title">
            {pending ? "放弃未保存的修改？" : "本地版本"}
          </h2>
          <button
            aria-label="关闭本地版本"
            onClick={() => dialog.current?.close()}
          >
            <X size={16} />
          </button>
        </div>
        {pending ? (
          <>
            <p>
              载入{pending === "saved" ? "已保存的草稿" : "发布版本"}
              会替换当前编辑内容。已保存的数据不受影响。
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPending(null)}>取消</button>
              <button className="primary" onClick={() => load(pending)}>
                确认载入
              </button>
            </div>
          </>
        ) : (
          <>
            <p>只保留此浏览器中的一份草稿和最近一次发布。载入后可继续修改。</p>
            {saved && (
              <section>
                <strong>已保存的草稿</strong>
                <Summary draft={saved} />
                <button
                  disabled={!isDirty(state)}
                  onClick={() => load("saved")}
                >
                  载入草稿
                </button>
              </section>
            )}
            {published && (
              <section>
                <strong>已发布 · V{published.version}</strong>
                <time>{formatTime(published)}</time>
                <Summary draft={published.draft} />
                <button
                  disabled={
                    !state.jsonError && sameDraft(draft, published.draft)
                  }
                  onClick={() => load("published")}
                >
                  载入发布版本
                </button>
              </section>
            )}
          </>
        )}
      </dialog>
    </>
  );
}

export function PublishReview({
  report,
  navigate,
}: {
  report: ReturnType<typeof checks>;
  navigate: (step: number, field?: string) => void;
}) {
  const { draft, published } = useCreator();
  const count = report.filter((c) => !c.error).length;
  return (
    <div className="report">
      <h2>
        发布前检查{" "}
        <small>
          {count} / {report.length} 已通过
        </small>
      </h2>
      <progress aria-label="已通过检查" max={report.length} value={count} />
      <Summary draft={draft} />
      <div>
        {report.map((c) => (
          <div
            className={"checkrow" + (c.error ? " attention" : "")}
            key={c.title}
          >
            {c.error ? (
              <CircleX size={21} />
            ) : (
              <CircleCheck color="#28ae63" size={21} />
            )}
            <span>{c.error || c.title}</span>
            <button
              className="ml-auto"
              onClick={() => navigate(c.step, c.error ? c.field : undefined)}
            >
              {c.error ? "去修改" : "修改"}
            </button>
          </div>
        ))}
      </div>
      <p className="publish-note">
        {count < report.length
          ? "还有 " + (report.length - count) + " 项需要修改，完成后即可发布。"
          : published
            ? "发布后将替换本地版本 V" + published.version + "，同时更新草稿。"
            : "发布后将同时保存草稿和发布版本，仅此浏览器可见。"}
      </p>
    </div>
  );
}

export function Published({
  release,
  play,
  edit,
}: {
  release: Release;
  play: () => void;
  edit: () => void;
}) {
  return (
    <div className="published">
      <div className="success-badge">
        <Check size={54} strokeWidth={4} />
      </div>
      <h2 role="status">发布成功</h2>
      <p>已保存到此浏览器 · V{release.version}</p>
      <time>{formatTime(release)}</time>
      <Summary draft={release.draft} />
      <div className="success-actions">
        <button onClick={edit}>继续编辑</button>
        <button className="primary" onClick={play}>
          <Play size={17} fill="currentColor" />
          立即试玩
        </button>
      </div>
    </div>
  );
}
