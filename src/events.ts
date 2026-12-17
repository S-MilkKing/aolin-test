import { create } from "zustand";

type EventName =
  | "filterCards"
  | "customAction"
  | "customReply"
  | "openAbility"
  | "closeAbility"
  | "spinStart"
  | "wheelResult"
  | "spinCancel"
  | "setMood"
  | "saveMood"
  | "viewMoodHistory"
  | "deleteMood"
  | "startReply"
  | "abortReply"
  | "finishReply"
  | "loadError"
  | "retry"
  | "loadSuccess"
  | "networkChange"
  | "themeChange";
export interface Log {
  id: number;
  time: string;
  name: EventName;
  value: string;
}
interface Events {
  logs: Log[];
  emit: (name: EventName, value: string) => void;
  clear: () => void;
}
export const useEvents = create<Events>((set) => ({
  logs: [],
  emit: (name, value) =>
    set(({ logs }) => ({
      logs: [
        {
          id: (logs[0]?.id ?? 0) + 1,
          time: new Date().toTimeString().slice(0, 8),
          name,
          value,
        },
        ...logs,
      ].slice(0, 100),
    })),
  clear: () => set({ logs: [] }),
}));
