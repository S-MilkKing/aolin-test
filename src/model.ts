import {
  Utensils,
  Heart,
  Dices,
  Music,
  Star,
  Flower2,
  Layers,
  Gamepad2,
  Clapperboard,
} from "lucide-react";

export const covers = {
  mood: import.meta.env.BASE_URL + "mood.png",
  "food-wheel": import.meta.env.BASE_URL + "wheel.png",
};

export const categories = [
  { label: "能力馆", Icon: Layers },
  { label: "游戏屋", Icon: Gamepad2 },
  { label: "小剧场", Icon: Clapperboard },
] as const;
export const icons = [
  ["🍜", "餐饮", Utensils],
  ["❤️", "爱心", Heart],
  ["🎲", "骰子", Dices],
  ["🎵", "音乐", Music],
  ["⭐", "星星", Star],
  ["🌸", "花朵", Flower2],
] as const;
export const colors = [
  ["橙色", "#ff7600"],
  ["珊瑚红", "#ff6974"],
  ["黄色", "#ffc439"],
  ["绿色", "#67c47b"],
  ["蓝色", "#618eff"],
  ["紫色", "#ad75ee"],
] as const;

// Keep the original keys so older local drafts still resolve to the same icons.
export function iconFor(key: BasicInfo["icon"]) {
  return icons.find(([id]) => id === key)![2];
}
export interface BasicInfo {
  cover?: string;
  name: string;
  description: string;
  category: (typeof categories)[number]["label"];
  icon: (typeof icons)[number][0];
  color: (typeof colors)[number][1];
}

export const initial: BasicInfo = {
  name: "今晚吃什么",
  description: "把晚餐的选择交给转盘吧！",
  category: "游戏屋",
  icon: "🍜",
  color: "#ff7600",
};
