import { playable } from "./config";
import { EventConsole } from "./EventConsole";
import {
  NetworkScreen,
  useNetwork,
  modes,
  type Network,
} from "./NetworkScreen";
import "./preview.css";
import { Custom, Cover } from "./Custom";
import { Mood } from "./Mood";
import type { Kind } from "./creator";
import { Wheel } from "./Wheel";
import { useEvents } from "./events";
import { useCreator } from "./creator";
import {
  useImperativeHandle,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  BatteryFull,
  ChevronLeft,
  Ellipsis,
  Moon,
  Play,
  Signal,
  Sun,
  Wifi,
} from "lucide-react";
import { iconFor, type BasicInfo } from "./model";

function Phone({
  playing,
  setPlaying,
  info,
  dark,
  network,
  retry,
}: {
  playing: Kind | null;
  setPlaying: (value: Kind | null) => void;
  info: BasicInfo;
  dark: boolean;
  network: Network;
  retry: () => void;
}) {
  const {
    step,
    validConfig: config,
    draft: { trigger },
  } = useCreator();
  const custom = config.type === "custom";
  const waiting = custom && !playable(config);
  const mood = config.type === "mood";

  const emit = useEvents((s) => s.emit);
  function close() {
    setPlaying(null);
    if (playing) emit("closeAbility", playing);
  }
  useLayoutEffect(() => {
    if (playing && playing !== config.type) close();
  }, [config.type, playing]);
  const ready = custom && !waiting && step === 1 && network === "normal";
  useLayoutEffect(() => {
    if (ready && playing !== "custom") {
      setPlaying("custom");
      emit("openAbility", "custom");
    }
  }, [ready]);
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(1, width / 399, height / 836));
    });
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, []);
  const Icon = iconFor(info.icon);
  return (
    <div className="stage" ref={host}>
      <div className="frame" style={{ transform: "scale(" + scale + ")" }}>
        <div className={dark ? "screen night" : "screen"}>
          <div className="system flex items-center gap-2">
            <b className="mr-auto">9:41</b>
            <Signal />
            <Wifi />
            <BatteryFull />
          </div>
          {network !== "normal" ? (
            <NetworkScreen network={network} retry={retry} />
          ) : waiting ? (
            <>
              <div className="appbar flex items-center gap-3">
                <ChevronLeft />
                小小世界
              </div>
              <div className="phone-content custom-wait">
                <Cover info={info} />
                <h2>等待配置</h2>
                <p>
                  添加按钮或卡片，或填入示例
                  <br />
                  即可在这里试玩
                </p>
              </div>
            </>
          ) : playing === config.type ? (
            custom ? (
              <Custom
                key={JSON.stringify(config)}
                info={info}
                config={config}
                close={close}
              />
            ) : mood ? (
              <Mood
                key={JSON.stringify(config)}
                info={info}
                config={config}
                close={close}
              />
            ) : (
              <Wheel info={info} config={config} close={close} />
            )
          ) : (
            <>
              <div className="appbar flex items-center gap-3">
                <ChevronLeft />
                小小世界
                <Ellipsis className="ml-auto" />
              </div>
              <div className="phone-content">
                <article className={step === 1 ? "compact" : ""}>
                  {info.cover ? (
                    <img src={info.cover} alt="自定义入口封面" />
                  ) : custom ? (
                    <Cover info={info} />
                  ) : (
                    <img
                      src={mood ? "/mood.png" : "/wheel.png"}
                      alt={mood ? "心情胶囊封面" : "美食转盘封面"}
                    />
                  )}
                  <div
                    className="entry"
                    style={{
                      background:
                        "linear-gradient(120deg," +
                        info.color +
                        "15," +
                        info.color +
                        "30)",
                    }}
                  >
                    <div
                      className="flex items-center gap-2 font-bold"
                      style={{ color: "inherit" }}
                    >
                      <span className="glyph" style={{ color: info.color }}>
                        <Icon size={25} strokeWidth={2.5} />
                      </span>
                      {info.category}
                    </div>
                    <h2>{info.name.trim() || "未命名能力"}</h2>
                    <p>{info.description.trim() || "添加一句话简介"}</p>
                    <button
                      onClick={() => {
                        setPlaying(config.type);
                        emit("openAbility", config.type);
                      }}

                      style={{
                        background: info.color,
                        color: info.color === "#ffc439" ? "#322000" : "white",
                      }}
                    >
                      <Play fill="currentColor" />
                      开始试玩
                    </button>
                  </div>
                </article>
                {step === 1 && !custom && (
                  <div className="details">
                    <strong>{mood ? config.greeting : "转盘选项"}</strong>
                    {!mood && <small> · {config.duration / 1000} 秒</small>}
                    {mood ? (
                      <p>
                        {config.tone} ·{" "}
                        {config.streaming ? "逐字显示" : "完整显示"}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {config.options.map((v, i) => (
                          <span key={i}>{v.trim() || "待填写"}</span>
                        ))}
                      </div>
                    )}
                    <p>唤醒词 · {trigger.trim() || "待填写"}</p>
                  </div>
                )}
              </div>
            </>
          )}
          <div className="gesture" />
        </div>
      </div>
    </div>
  );
}

export function Preview({
  info,
  ref,
}: {
  info: BasicInfo;
  ref: Ref<{ play: () => void }>;
}) {
  const [playing, setPlaying] = useState<Kind | null>(null);
  const container = useRef<HTMLElement>(null);
  const kind = useCreator((s) => s.validConfig.type);
  const { network, select } = useNetwork(kind);
  const emit = useEvents((s) => s.emit);
  const stale = useCreator(
    (s) =>
      !(s.validConfig.type === "custom" && !playable(s.validConfig)) &&
      (!!s.jsonError || s.draft.config !== s.validConfig),
  );
  const [dark, setDark] = useState(false);
  useImperativeHandle(ref, () => ({
    play() {
      select("normal");
      if (playing !== kind) {
        setPlaying(kind);
        emit("openAbility", kind);
      }
      container.current?.scrollIntoView({ block: "nearest" });
    },
  }));
  return (
    <section ref={container} className="preview">
      <div className="toolbar flex items-center gap-2">
        <h2 className="mr-auto">实时预览</h2>
        {modes.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={
              network === id || (network === "retrying" && id === "slow")
            }
            onClick={() => select(id)}
          >
            {label}
          </button>
        ))}
        <button
          aria-label="深色预览"
          aria-pressed={dark}
          onClick={() => {
            setDark(!dark);
            emit("themeChange", dark ? "light" : "dark");
          }}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      {stale && (
        <div className="stale" role="status">
          正在预览上次有效的玩法配置
        </div>
      )}
      <Phone
        playing={playing}
        setPlaying={setPlaying}
        info={info}
        dark={dark}
        network={network}
        retry={() => select("retrying")}
      />
      <EventConsole />
    </section>
  );
}
