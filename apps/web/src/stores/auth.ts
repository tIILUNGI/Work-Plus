import { create } from "zustand";
import { api } from "../services/api";

export type AuthUser = { id: string; email: string; name: string; avatarUrl: string | null; emailVerifiedAt: string | null };
export type WorkspaceSummary = { id: string; name: string; type: "PERSONAL" | "ORGANIZATION"; role: string; isDefault: boolean };

type AuthState = {
  user: AuthUser | null;
  workspaces: WorkspaceSummary[];
  loading: boolean;
  error: string | null;
  fetchMe: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  workspaces: [],
  loading: true,
  error: null,
  setUser: (user) => set({ user }),
  fetchMe: async () => {
    if (!get().user) set({ loading: true, error: null });
    try {
      const data = await api.get<{ user: AuthUser; workspaces: WorkspaceSummary[] }>("/api/v1/auth/me");
      set({ user: data.user, workspaces: data.workspaces, loading: false });
    } catch {
      // Keep existing session on transient failures (e.g. API offline/demo fallback hiccup).
      set((s) => ({ user: s.user, workspaces: s.workspaces, loading: false }));
    }
  },
  logout: async () => {
    try {
      await api.post("/api/v1/auth/logout");
    } finally {
      set({ user: null, workspaces: [] });
    }
  },
}));
