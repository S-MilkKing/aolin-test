import { useLayoutEffect, useState } from "react";
import { ChevronLeft, Ellipsis, RefreshCw } from "lucide-react";
import type { Kind } from "./creator";
import { useEvents } from "./events";

export const modes = [
  ["normal", "正常"],
  ["slow", "弱网"],
  ["error", "报错"],
] as const;
type Mode = (typeof modes)[number][0];
export type Network = Mode | "retrying";

export function useNetwork(kind: Kind) {
  const [network, setNetwork] = useState<Network>("normal");
  const emit = useEvents((s) => s.emit);
  // A pending retry belongs only to the template that started it.
  useLayoutEffect(() => {
    setNetwork("normal");
  }, [kind]);
  useLayoutEffect(() => {
    if (network !== "retrying") return;
    const timer = window.setTimeout(() => {
      setNetwork("normal");
      emit("loadSuccess", kind);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [network, kind, emit]);

  function select(next: Network) {
    if (network === next) return;
    setNetwork(next);
    if (next === "error") emit("loadError", kind);
    else if (next === "retrying") emit("retry", kind);
    else emit("networkChange", next);
  }
  return { network, select };
}

function OfflineCloud() {
  return (
    <svg className="offline-cloud" viewBox="0 0 240 190" aria-hidden="true">
      <defs>
        <radialGradient id="cloud" cx=".4" cy=".24" r=".8">
          <stop stopColor="white" />
          <stop offset=".66" stopColor="#fff6ec" />
          <stop offset="1" stopColor="#e5c6b4" />
        </radialGradient>
        <linearGradient id="wire" x2="0" y2="1">
          <stop stopColor="#ffb54e" />
          <stop offset="1" stopColor="#ff6800" />
        </linearGradient>
        <g id="plug">
          <path
            d="M12 165C34 142 41 177 68 162"
            stroke="url(#wire)"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M98 155h11m-11 13h11"
            fill="none"
            stroke="#988271"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect
            x="65"
            y="149"
            rx="11"
            width="32"
            height="25"
            fill="url(#wire)"
          />
          <rect
            x="88"
            y="144"
            rx="6"
            width="12"
            height="35"
            fill="url(#wire)"
          />
        </g>
      </defs>
      <path
        fill="url(#cloud)"
        d="M65 121a32 32 0 1 1 9-63a49 49 0 0 1 94 0a32 32 0 1 1 7 63Z"
      />
      <g fill="#ffa59a">
        <ellipse cx="80" cy="93" rx="10" ry="5" />
        <ellipse cx="160" cy="93" rx="10" ry="5" />
      </g>
      <path
        d="M83 77q7 12 15 0m44 0q8 12 15 0m-48 25q11-14 22 0"
        stroke="#54302a"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M182 36l6-15m9 28 14-8m-97 99-5-8m17 8 5-8"
        stroke="#ffab2a"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <use href="#plug" />
      <use href="#plug" transform="translate(240 0) scale(-1 1)" />
    </svg>
  );
}

export function NetworkScreen({
  network,
  retry,
}: {
  network: Exclude<Network, "normal">;
  retry: () => void;
}) {
  return (
    <>
      <div className="appbar flex items-center gap-3">
        <ChevronLeft />
        小小世界
        <Ellipsis className="ml-auto" />
      </div>
      {network === "error" ? (
        <div className="load-error">
          <OfflineCloud />
          <div role="alert">
            <h2>加载失败</h2>
            <p>网络开小差了，请稍后重试</p>
          </div>
          <button onClick={retry}>
            <RefreshCw size={22} />
            重新加载
          </button>
        </div>
      ) : (
        <div className="loading-card" role="status">
          <div className="skeleton" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <p>{network === "retrying" ? "正在重新加载…" : "加载中…"}</p>
        </div>
      )}
    </>
  );
}
