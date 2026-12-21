import { create } from "zustand";
import { persist } from "zustand/middleware";

export const demo = import.meta.env.VITE_DEMO_MODE === "true";
export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      signedOut: false,
      setAuth: (user, token) => set({ user, token, signedOut: false }),
      setWatch: (watchlist) => set((s) => ({ user: { ...s.user, watchlist } })),
      logout: () => {
        useDesk.setState(initial);
        set({ token: null, user: null, signedOut: true });
      },
    }),
    { name: demo ? "stockbreakers-practice-auth" : "stockbreakers-auth" },
  ),
);
const initial = {
  equityTape: [],
  stocks: [],
  history: {},
  market: null,
  connected: false,
  error: "",
  summary: null,
  holdings: [],
  analytics: null,
  orders: [],
  settings: null,
  toast: null,
};
export const useDesk = create(() => initial);
export const patch = useDesk.setState;
let timer;
export function notify(text, bad = false) {
  patch({ toast: { text, bad } });
  clearTimeout(timer);
  timer = setTimeout(() => patch({ toast: null }), 3600);
}
