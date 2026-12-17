import { useState } from "react";
import { z } from "zod";
import { BookHeart, Trash2 } from "lucide-react";
import { moods, type MoodId } from "./moodStream";
import { tones } from "./config";
import { useEvents } from "./events";

const key = "aolin.mood.history.v1";
const historySchema = z.array(
  z.object({
    id: z.string().min(1),
    createdAt: z.iso.datetime(),
    mood: z.enum(Object.keys(moods) as MoodId[]),
    tone: z.enum(tones),
    text: z.string().min(1),
  }),
);
type Entry = z.infer<typeof historySchema>[number];
function readHistory() {
  return historySchema.parse(JSON.parse(localStorage.getItem(key) ?? "[]"));
}

export function useMoodHistory() {
  const [{ entries, error }, setHistory] = useState(() => {
    try {
      return { entries: readHistory(), error: "" };
    } catch {
      return { entries: [], error: "暂时无法读取本机的心情记录。" };
    }
  });
  function commit(change: (items: Entry[]) => Entry[]) {
    try {
      const updated = change(readHistory());
      localStorage.setItem(key, JSON.stringify(updated));
      setHistory({ entries: updated, error: "" });
      return true;
    } catch {
      setHistory({
        entries,
        error: "心情记录读写失败，请检查浏览器的存储权限和空间。",
      });
      return false;
    }
  }
  function save(mood: MoodId, text: string, tone: Entry["tone"]) {
    const id = Date.now() + "-" + Math.random().toString(36).slice(2);
    const entry = { id, mood, text, tone, createdAt: new Date().toISOString() };
    return commit((items) => [entry, ...items]) ? id : undefined;
  }
  function remove(id: string) {
    return commit((items) => items.filter((item) => item.id !== id));
  }
  return { entries, error, save, remove };
}
export function MoodHistory({
  entries,
  error,
  remove,
}: Pick<ReturnType<typeof useMoodHistory>, "entries" | "error" | "remove">) {
  const [pending, setPending] = useState<string>();
  const emit = useEvents((s) => s.emit);
  return (
    <div className="phone-content mood-history">
      <div className="history-heading">
        <BookHeart size={24} />共 {entries.length} 条
      </div>
      {error && (
        <p className="mood-error" role="alert">
          {error}
        </p>
      )}
      {!entries.length && !error && (
        <div className="history-empty">
          <BookHeart size={54} />
          <strong>还没有心情记录</strong>
          <p>
            选一个心情，等回复完成后
            <br />
            点「记录一下」保存这封回信。
          </p>
        </div>
      )}
      {entries.map((entry) => {
        const { face, label } = moods[entry.mood];
        return (
          <section key={entry.id} className="history-item">
            <div className="history-meta">
              <span aria-hidden="true">{face}</span>
              <div>
                <strong>{label}</strong> · {entry.tone}
                <time dateTime={entry.createdAt}>
                  {new Date(entry.createdAt).toLocaleString("zh-CN", {
                    hour12: false,
                  })}
                </time>
              </div>
              <button
                aria-label={"删除" + label + "记录"}
                onClick={() => setPending(entry.id)}
              >
                <Trash2 size={19} />
              </button>
            </div>
            <p>{entry.text}</p>
            {pending === entry.id && (
              <div className="history-confirm">
                删除这条记录？
                <button onClick={() => setPending(undefined)}>取消</button>
                <button
                  onClick={() => {
                    if (remove(entry.id)) {
                      emit("deleteMood", entry.mood);
                      setPending(undefined);
                    }
                  }}
                >
                  确认删除
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
