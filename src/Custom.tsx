import { Blocks } from "./Blocks";
import { iconFor } from "./model";
import { useState } from "react";
import { ChevronLeft, X } from "lucide-react";
import { replyFor, type CustomConfig } from "./config";
import { useEvents } from "./events";
import type { BasicInfo } from "./model";
import "./custom.css";

export function Cover({ info }: { info: BasicInfo }) {
  const Glyph = iconFor(info.icon);
  return (
    <div
      className="custom-cover"
      aria-hidden="true"
      style={{ color: info.color }}
    >
      {info.icon === "⭐" ? (
        <svg viewBox="0 0 200 166" width="195">
          <defs>
            <linearGradient id="sunny" x2="0.25" y2="1">
              <stop stopColor="#ffed87" />
              <stop offset="1" stopColor="#ffb513" />
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="151" rx="45" ry="6" fill="#a8430017" />
          <g transform="rotate(-8 100 80)">
            <path
              d="M89 21Q100 1 111 21L129 49L163 55Q183 60 168 77L145 100L149 133Q151 153 131 145L100 129L69 145Q49 153 51 133L55 100L32 77Q17 60 37 55L71 49Z"
              fill="url(#sunny)"
              stroke="#ffa528"
              strokeWidth="4"
            />
            <path
              d="M45 65L72 60Q79 59 84 50L95 31"
              fill="none"
              stroke="#fff7bc"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M80 78v6m40-6v6M93 88q7 10 14 0"
              stroke="#733c17"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <g fill="#ff926a">
              <ellipse cx="69" cy="93" rx="9" ry="5" />
              <ellipse cx="131" cy="93" rx="9" ry="5" />
            </g>
          </g>
          <path
            fill="currentColor"
            d="M31 12l4 12 11 4-11 4-4 12-4-12-11-4 11-4zM171 101l4 11 10 4-10 4-4 11-4-11-10-4 10-4zM159 17l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"
          />
        </svg>
      ) : (
        <Glyph size={96} />
      )}
    </div>
  );
}

export function Custom({
  config,
  info,
  close,
}: {
  config: CustomConfig;
  info: BasicInfo;
  close: () => void;
}) {
  const emit = useEvents((s) => s.emit);
  const [result, setResult] = useState<{ label: string; value: string } | null>(
    null,
  );
  const title = config.title?.trim() || info.name.trim() || "未命名能力";
  return (
    <div className="wheel-app">
      <div className="appbar wheel-nav">
        <button aria-label="返回小小世界" onClick={close}>
          <ChevronLeft />
        </button>
        <strong>{title}</strong>
        <button aria-label="关闭试玩" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="phone-content custom-play">
        {config.blocks ? (
          <>
            {config.text?.trim() && (
              <p className="block-description">{config.text}</p>
            )}
            <Blocks blocks={config.blocks} color={info.color} />
          </>
        ) : (
          <div className="custom-intro">
            <Cover info={info} />
            <h2>{title}</h2>
            {config.text?.trim() && <p>{config.text}</p>}
          </div>
        )}
        {config.actions.length > 0 && (
          <>
            <div className="custom-result" aria-live="polite">
              <small>{result?.label || "互动回复"}</small>
              <strong>{result?.value || "点击下方按钮，看看会收到什么"}</strong>
            </div>
            <div className="custom-actions">
              {config.actions.map((action, i) => (
                <button
                  key={i}
                  style={{
                    background: info.color,
                    color: info.color === "#ffc439" ? "#322000" : "white",
                  }}
                  onClick={() => {
                    const value = replyFor(action);
                    emit("customAction", action.label);
                    setResult({ label: action.label, value });
                    emit("customReply", value);
                  }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
