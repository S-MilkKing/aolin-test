import { useState, type CSSProperties } from "react";
import { MessageCircle, ChevronRight, MessagesSquare } from "lucide-react";
import type { Block } from "./config";
import { useEvents } from "./events";
import "./blocks.css";

type Grid = Extract<Block, { type: "cardGrid" }>;
function CardGrid({ grid }: { grid: Grid }) {
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<Grid["items"][number] | null>(null);
  const emit = useEvents((s) => s.emit);
  const categories = [
    ...new Set(
      grid.items.flatMap((item) => (item.category ? [item.category] : [])),
    ),
  ];
  const items = grid.items.filter(
    (item) => !category || item.category === category,
  );
  return (
    <div className="card-group">
      {grid.title && <h3>{grid.title}</h3>}
      {categories.length > 0 && (
        <div className="card-filters" role="group" aria-label="按分类筛选">
          {[null, ...categories].map((c) => (
            <button
              key={c === null ? "all" : "category-" + c}
              aria-pressed={c === category}
              onClick={() => {
                setCategory(c);
                setSelected(null);
                emit("filterCards", c ?? "全部");
              }}
            >
              {c ?? "全部（" + grid.items.length + "）"}
            </button>
          ))}
        </div>
      )}
      <div className="reply-grid">
        {items.map((item, i) => (
          <button
            key={i}
            className="reply-tile"
            aria-pressed={item === selected}
            onClick={(e) => {
              setSelected(item);
              emit("customAction", item.title);
              emit("customReply", item.reply);
              const button = e.currentTarget;
              requestAnimationFrame(() =>
                button.scrollIntoView({ block: "nearest" }),
              );
            }}
          >
            <span>
              <MessageCircle size={20} />
              {item.category && <small>{item.category}</small>}
            </span>
            <strong>{item.title}</strong>
            {item.subtitle && (
              <span className="tile-subtitle">{item.subtitle}</span>
            )}
            {item === selected ? (
              <span className="tile-answer" role="status">
                {item.reply}
              </span>
            ) : (
              <span className="tile-link">
                查看回复
                <ChevronRight size={17} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Blocks({ blocks, color }: { blocks: Block[]; color: string }) {
  return (
    <div
      className="custom-blocks"
      style={{ "--block-color": color } as CSSProperties}
    >
      {blocks.map((block, i) =>
        block.type === "banner" ? (
          <div key={i} className="block-banner">
            <MessagesSquare size={30} />
            <h2>{block.title}</h2>
            {block.text && <p>{block.text}</p>}
          </div>
        ) : (
          <CardGrid grid={block} key={i} />
        ),
      )}
    </div>
  );
}
