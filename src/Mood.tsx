import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  ChevronLeft,
  X,
  Square,
  RotateCw,
  Heart,
  Check,
  BookmarkPlus,
  BookHeart,
  ChevronRight,
} from "lucide-react";
import { MoodHistory, useMoodHistory } from "./MoodHistory";
import type { Config } from "./config";
import type { BasicInfo } from "./model";
import { useEvents } from "./events";
import { Companion } from "./Companion";
import { moods, replies, streamReply, type MoodId } from "./moodStream";
import "./mood.css";

type MoodConfig = Extract<Config, { type: "mood" }>;
const statusLabels = {
  idle: "心情回信",
  writing: "正在回复",
  done: "回复完成",
  stopped: "已停止回复",
};
export function Mood({
  info,
  config,
  close,
}: {
  info: BasicInfo;
  config: MoodConfig;
  close: () => void;
}) {
  const [selected, setSelected] = useState<MoodId | null>(null);
  const [status, setStatus] = useState<keyof typeof statusLabels>("idle");
  const [text, setText] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedId, setSavedId] = useState<string>();
  const { entries, save, remove, error } = useMoodHistory();
  const saved = entries.some((entry) => entry.id === savedId);
  const active = useRef<{ controller: AbortController; mood: MoodId } | null>(
    null,
  );
  const next = useRef<Partial<Record<MoodId, number>>>({});
  const emit = useEvents((s) => s.emit);
  function abort() {
    const current = active.current;
    if (!current) return;
    active.current = null;
    current.controller.abort();
    emit("abortReply", current.mood);
  }
  useLayoutEffect(() => () => abort(), []);
  function choose(id: MoodId) {
    abort();
    setSavedId(undefined);
    setSelected(id);
    emit("setMood", id);
    const variants = replies[config.tone][id];
    const index = next.current[id] ?? 0;
    next.current[id] = (index + 1) % variants.length;
    const message = variants[index];
    const controller = new AbortController();
    active.current = { controller, mood: id };
    setStatus("writing");
    emit("startReply", id);
    function finish() {
      if (active.current?.controller !== controller) return;
      active.current = null;
      setStatus("done");
      emit("finishReply", id);
    }
    if (config.streaming) {
      streamReply(
        message,
        controller.signal,
        (value) => {
          if (active.current?.controller === controller) setText(value);
        },
        finish,
      );
    } else {
      setText(message);
      finish();
    }
  }
  function leave() {
    abort();
    close();
  }
  return (
    <div
      className="mood-app"
      style={
        {
          "--accent": info.color,
          "--sky": selected ? moods[selected].color : info.color,
        } as CSSProperties
      }
    >
      <div className="appbar wheel-nav">
        <button
          aria-label={historyOpen ? "返回心情胶囊" : "返回小小世界"}
          onClick={historyOpen ? () => setHistoryOpen(false) : leave}
        >
          <ChevronLeft />
        </button>
        <strong>
          {historyOpen ? "心情记录" : info.name.trim() || "心情胶囊"}
        </strong>
        <button aria-label="关闭试玩" onClick={leave}>
          <X size={20} />
        </button>
      </div>
      {historyOpen ? (
        <MoodHistory entries={entries} remove={remove} error={error} />
      ) : (
        <div className="phone-content">
          <div className="mood-hero">
            <Companion mood={selected} />
            <h2>{config.greeting}</h2>
          </div>
          <div className="feelings" role="group" aria-label="选择心情">
            {(Object.keys(moods) as MoodId[]).map((id) => (
              <button
                key={id}
                aria-pressed={id === selected}
                onClick={() => choose(id)}
              >
                <span aria-hidden="true">{moods[id].face}</span>
                {moods[id].label}
              </button>
            ))}
          </div>
          <section
            className="letter"
            aria-live="polite"
            aria-busy={status === "writing"}
          >
            <div>
              <Heart size={17} fill="currentColor" />
              {statusLabels[status]}
              <span>{config.tone}</span>
            </div>
            <p className={status}>
              {text || "点选上方的心情，收一封写给你的回信。"}
            </p>
          </section>
          {selected && (
            <div className="mood-actions">
              <button
                className="reply-control"
                onClick={() => {
                  if (status === "writing") {
                    abort();
                    setStatus("stopped");
                  } else choose(selected);
                }}
              >
                {status === "writing" ? (
                  <>
                    <Square size={15} fill="currentColor" />
                    停止回复
                  </>
                ) : (
                  <>
                    <RotateCw size={17} />
                    再听一句
                  </>
                )}
              </button>
              <button
                className="reply-control save-mood"
                disabled={status !== "done" || saved}
                onClick={() => {
                  if (status !== "done" || saved) return;
                  const id = save(selected, text, config.tone);
                  if (id) {
                    setSavedId(id);
                    emit("saveMood", selected);
                  }
                }}
              >
                {saved ? <Check size={19} /> : <BookmarkPlus size={19} />}
                {saved ? "已记录" : "记录一下"}
              </button>
            </div>
          )}
          {error && (
            <p className="mood-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="history-link"
            aria-label="心情记录"
            onClick={() => {
              setHistoryOpen(true);
              emit("viewMoodHistory", String(entries.length));
            }}
          >
            <BookHeart size={23} />
            心情记录
            <small>
              {entries.length ? entries.length + " 条" : "暂无记录"}
            </small>
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
