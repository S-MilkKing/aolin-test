export const moods = {
  happy: { label: "开心", face: "😄", color: "#ffbb39" },
  calm: { label: "平静", face: "😌", color: "#5bc0af" },
  sad: { label: "难过", face: "😢", color: "#799ced" },
  annoyed: { label: "烦躁", face: "😣", color: "#ff855e" },
} as const;
export type MoodId = keyof typeof moods;

export const replies = {
  温柔陪伴: {
    happy: [
      "真好呀！把今天最开心的那一刻留在这里，以后想起来还能再笑一次。",
      "这一刻值得好好庆祝。要不要给今天取个可爱的名字？",
    ],
    calm: [
      "就这样慢慢坐一会儿吧。此刻不需要赶去哪里，也不用急着做决定。",
      "喜欢这样的安静。听听周围的声音，让这份平静多停留一会儿。",
    ],
    sad: [
      "听起来，今天有点难熬。想说的时候再说，我陪你在这里坐一会儿。",
      "给你一个拥抱。难过的时候，可以先把手头的事放一放。",
    ],
    annoyed: [
      "心里乱糟糟的吧？先给自己留一分钟，等舒服一点再处理眼前的事。",
      "今天辛苦了。要不要先换个地方坐坐，给自己一点安静的空间？",
    ],
  },
  轻松幽默: {
    happy: [
      "收到一份超大号快乐！我先替你存进罐子，留着下次打开。",
      "今天的快乐有点超标，建议分一点给明天的自己！",
    ],
    calm: [
      "今天是静音模式。连路过的云朵都记得把脚步放轻。",
      "心情像刚倒好的白开水，没什么戏剧性，喝起来刚刚好。",
    ],
    sad: [
      "借你一朵软乎乎的云。今天允许下点小雨，我来帮你撑伞。",
      "抱抱服务已上线，不用排队，也不需要先把心情整理好。",
    ],
    annoyed: [
      "脑袋里的标签页好像开得有点多。要不要先关掉最吵的那一个？",
      "先把烦恼放进暂停区，给今天的自己放个五分钟小假。",
    ],
  },
  安静倾听: {
    happy: [
      "我在听。今天发生了什么，让你这么开心？",
      "如果想记住今天的一个画面，你会选哪一幕？",
    ],
    calm: [
      "此刻的平静是什么样的？如果想安静待着，我们也可以什么都不说。",
      "今天有没有一个让你觉得很自在的瞬间？",
    ],
    sad: [
      "我在这里。刚才发生了什么？你可以只说最想说的那一小段。",
      "如果愿意说说，今天最让你难过的是哪一刻？",
    ],
    annoyed: [
      "现在最让你烦的是哪件事？慢慢说就好。",
      "刚才是哪一刻让你觉得受够了？我愿意听。",
    ],
  },
} satisfies Record<string, Record<MoodId, string[]>>;

// One controller owns one timer. Abort synchronously prevents any later delivery.
export function streamReply(
  text: string,
  signal: AbortSignal,
  onText: (value: string) => void,
  onDone: () => void,
  delay = 68,
) {
  if (signal.aborted) return;
  const chars = Array.from(text);
  let value = "",
    index = 0;
  let timer: ReturnType<typeof setTimeout>;
  function cancel() {
    clearTimeout(timer);
  }
  function tick() {
    if (signal.aborted) return;
    value += chars[index++];
    onText(value);
    if (signal.aborted) return;
    if (index === chars.length) {
      signal.removeEventListener("abort", cancel);
      onDone();
    } else timer = setTimeout(tick, delay);
  }
  signal.addEventListener("abort", cancel, { once: true });
  tick();
}
