import { useRef } from "react";
import { SquareTerminal, Expand, X } from "lucide-react";
import { useEvents, type Log } from "./events";

function Timeline({ logs }: { logs: Log[] }) {
  return (
    <ol>
      {logs.map((log) => (
        <li key={log.id}>
          <time>{log.time}</time> emit(&apos;
          <span data-event={log.name}>{log.name}</span>&apos;,{" "}
          {JSON.stringify(log.value)})
        </li>
      ))}
    </ol>
  );
}

export function EventConsole() {
  const { logs, clear } = useEvents();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <aside className="surface event-console">
      <div className="flex items-center gap-2">
        <SquareTerminal size={19} />
        <strong>SDK 事件监听</strong>
        <small className="count">{logs.length}</small>
        <button
          disabled={!logs.length}
          onClick={() => dialog.current?.showModal()}
          className="ml-auto"
          aria-label="展开事件记录"
          title="按发生顺序查看最近 100 条事件"
        >
          <Expand size={16} />
        </button>
        <button disabled={!logs.length} onClick={clear}>
          清空
        </button>
      </div>
      {logs.length ? (
        <div className="events" aria-label="最近事件，最新在前" tabIndex={0}>
          <Timeline logs={logs} />
        </div>
      ) : (
        <pre>暂无事件</pre>
      )}
      <dialog
        className="event-dialog"
        ref={dialog}
        aria-labelledby="event-title"
      >
        <div className="flex items-center justify-between">
          <h2 id="event-title">SDK 事件记录</h2>
          <button
            aria-label="关闭事件记录"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <p>按发生顺序显示，最多保留最近 100 条。</p>
        <div className="events">
          <Timeline logs={[...logs].reverse()} />
        </div>
      </dialog>
    </aside>
  );
}
