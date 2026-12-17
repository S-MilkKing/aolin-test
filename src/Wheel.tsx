import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, RotateCw, Play, X } from "lucide-react";
import type { BasicInfo } from "./model";
import type { Config } from "./config";
import { useEvents } from "./events";
import { sectorPath, spinTarget } from "./wheelMath";
import "./wheel.css";

type WheelConfig = Extract<Config, { type: "food-wheel" }>;
import { optionIcon } from "./optionIcon";
const palette = ["#fff0bc", "#ffc68e", "#ffddaa", "#ffae83"];
function WheelFace({ options }: { options: string[] }) {
  const n = options.length;
  return (
    <svg
      viewBox="-150 -150 300 300"
      role="img"
      aria-label={"转盘选项：" + options.join("、")}
    >
      <circle r="147" fill="var(--accent)" stroke="#ffefbf" strokeWidth="3" />
      {Array.from({ length: 24 }, (_, i) => (
        <circle
          key={i}
          transform={"rotate(" + i * 15 + ")"}
          cy="-137"
          r="4"
          fill="#fffbd4"
        />
      ))}
      {options.map((option, i) => {
        const angle = (360 * i) / n;
        const name = option.trim();
        const chars = Array.from(name);
        const max = n > 5 ? 3 : 4;
        const symbol = optionIcon(name);
        return (
          <g key={i} transform={"rotate(" + angle + ")"} data-sector={i}>
            <path
              d={sectorPath(n)}
              fill={palette[i % 4]}
              stroke="#fff5d5"
              strokeWidth="1.6"
            />
            <title>{name}</title>
            <g transform={n <= 5 ? "rotate(" + -angle + " 0 -79)" : undefined}>
              <g className={n <= 5 ? "upright" : undefined}>
                <text
                  y={n > 5 ? -94 : -83}
                  textAnchor="middle"
                  fontSize={n > 8 ? 22 : 31}
                  fontWeight="bold"
                  fill="#ab5524"
                >
                  {symbol}
                </text>
                <text
                  y="-57"
                  textAnchor="middle"
                  fontSize={n > 5 ? 13 : 16}
                  fontWeight="bold"
                  fill="#572909"
                  transform={
                    n > 5
                      ? "translate(0 -61) rotate(90) translate(0 62)"
                      : undefined
                  }
                >
                  {chars.length > max
                    ? chars.slice(0, max - 1).join("") + "…"
                    : name}
                </text>
              </g>
            </g>
          </g>
        );
      })}
      <circle r="26" fill="var(--accent)" stroke="#fff0ab" strokeWidth="4" />
      <path
        fill="#fff1a7"
        d="M0 -17 5 -6 17 -5 8 3 11 15 0 9 -11 15 -8 3 -17 -5 -5 -6Z"
      />
    </svg>
  );
}

function Round({ config }: { config: WheelConfig }) {
  const { options, duration } = config;
  const rotor = useRef<HTMLDivElement>(null);
  const labels = useRef<Animation[]>([]);
  const animation = useRef<Animation | null>(null);
  const angle = useRef(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const emit = useEvents((s) => s.emit);
  useLayoutEffect(
    () => () => {
      if (animation.current) {
        animation.current.onfinish = null;
        animation.current.cancel();
        labels.current.forEach((a) => a.cancel());
        animation.current = null;
        emit("spinCancel", "food-wheel");
      }
    },
    [emit],
  );
  function spin() {
    const disc = rotor.current;
    if (!disc || animation.current) return;
    const index = Math.floor(Math.random() * options.length);
    const target = spinTarget(angle.current, index, options.length, duration);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 0 : duration,
      easing: "cubic-bezier(.22,.04,.16,1)",
      fill: "forwards",
    };
    // Counter-rotate short labels around their own centers to keep them readable.
    labels.current = Array.from(
      disc.querySelectorAll<SVGGElement>(".upright"),
      (label) =>
        label.animate(
          [
            { transform: "rotate(" + -angle.current + "deg)" },
            { transform: "rotate(" + -target + "deg)" },
          ],
          timing,
        ),
    );
    const turn = disc.animate(
      [
        { transform: "rotate(" + angle.current + "deg)" },
        { transform: "rotate(" + target + "deg)" },
      ],
      timing,
    );
    animation.current = turn;
    setResult(null);
    setRunning(true);
    emit("spinStart", "food-wheel");
    turn.onfinish = () => {
      if (animation.current !== turn) return;
      angle.current = target % 360;
      disc.style.transform = "rotate(" + angle.current + "deg)";
      disc
        .querySelectorAll<SVGGElement>(".upright")
        .forEach(
          (label) =>
            (label.style.transform = "rotate(" + -angle.current + "deg)"),
        );
      labels.current.forEach((a) => a.cancel());
      labels.current = [];
      turn.cancel();
      animation.current = null;
      setRunning(false);
      setResult(index);
      emit("wheelResult", options[index]);
    };
  }
  return (
    <>
      <div className="wheel-hero">
        <div className="wheel-board">
          <div ref={rotor} className="rotor">
            <WheelFace options={options} />
          </div>
          <div className="pin" />
        </div>
      </div>
      <div className="wheel-result">
        <div aria-live="polite">
          <p>
            {running
              ? "正在旋转…"
              : result === null
                ? "每个选项机会相同"
                : "本次结果"}
          </p>
          <h2 key={result ?? "ready"}>
            {running
              ? "马上揭晓"
              : result === null
                ? "今天选哪个？"
                : options[result]}
          </h2>
        </div>
        <button disabled={running} onClick={spin}>
          {result === null && !running ? (
            <Play size={20} fill="currentColor" />
          ) : (
            <RotateCw size={20} />
          )}
          {running ? "旋转中…" : result === null ? "开始旋转" : "再转一次"}
        </button>
      </div>
      <div className="candidates">
        <strong>候选清单 · {options.length} 项</strong>
        <ol>
          {options.map((text, i) => (
            <li key={i} className={result === i ? "winner" : ""}>
              <b>{i + 1}</b>
              {text}
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

export function Wheel({
  info,
  config,
  close,
}: {
  info: BasicInfo;
  config: WheelConfig;
  close: () => void;
}) {
  return (
    <div
      className="wheel-app"
      style={{ "--accent": info.color } as CSSProperties}
    >
      <div className="appbar wheel-nav">
        <button aria-label="返回小小世界" onClick={close}>
          <ChevronLeft />
        </button>
        <strong>{info.name.trim() || "幸运转盘"}</strong>
        <button aria-label="关闭试玩" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="phone-content">
        <Round key={JSON.stringify(config)} config={config} />
      </div>
    </div>
  );
}
