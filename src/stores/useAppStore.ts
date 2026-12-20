"use client";

import { create } from "zustand";
import type { ActiveAppSummary } from "@/lib/types";

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

interface AppStoreState {
  activeApp: ActiveAppSummary | null;
  setActiveApp: (app: ActiveAppSummary | null) => void;
  appsList: ActiveAppSummary[];
  setAppsList: (apps: ActiveAppSummary[]) => void;
  cache: Record<string, CacheEntry>;
  getCache: <T>(key: string) => T | null;
  setCache: <T>(key: string, data: T, ttlMs?: number) => void;
  invalidateCache: (prefix?: string) => void;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  activeApp: null,
  setActiveApp: (app) => set({ activeApp: app }),
  appsList: [],
  setAppsList: (apps) => set({ appsList: apps }),
  cache: {},
  getCache: <T>(key: string): T | null => {
    const entry = get().cache[key];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      return null;
    }
    return entry.data as T;
  },
  setCache: <T>(key: string, data: T, ttlMs = 30_000) => {
    set((state) => ({
      cache: {
        ...state.cache,
        [key]: { data, expiresAt: Date.now() + ttlMs },
      },
    }));
  },
  invalidateCache: (prefix) => {
    if (!prefix) {
      set({ cache: {} });
      return;
    }
    set((state) => {
      const next: Record<string, CacheEntry> = {};
      for (const [key, entry] of Object.entries(state.cache)) {
        if (!key.startsWith(prefix)) {
          next[key] = entry;
        }
      }
      return { cache: next };
    });
  },
}));
