import { create } from "zustand";
import { persist } from "zustand/middleware";

type GameState = {
  xp: number;
  level: number;
  credits: number;
  completed: string[];
  completeQuest: (id: string, reward: number) => void;
  resetGame: () => void;
};
const initial = { xp: 0, level: 1, credits: 0, completed: [] as string[] };
export const useGameStore = create<GameState>()(persist((set) => ({
  ...initial,
  completeQuest: (id, reward) => set((state) => {
    if (state.completed.includes(id)) return state;
    const xp = state.xp + reward;
    return { xp, level: Math.floor(xp / 100) + 1, credits: state.credits + Math.max(10, Math.round(reward / 2)), completed: [...state.completed, id] };
  }),
  resetGame: () => set(initial),
}), { name: "neon-academy-save-v1" }));
