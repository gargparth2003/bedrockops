"use client";
import { create } from "zustand";
import type { Scenario } from "./types";
import { createScenario, rebalanceTasks } from "./workload";

const storageKey = "bedrockops-v3-scenarios";

interface ScenarioState {
  scenario: Scenario;
  saved: Scenario[];
  setScenario: (scenario: Scenario) => void;
  patch: (patch: Partial<Scenario>) => void;
  selectTemplate: (category: Scenario["category"]) => void;
  save: () => void;
  restore: () => void;
  reset: () => void;
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  scenario: createScenario(), saved: [],
  setScenario: scenario => set({ scenario }),
  patch: patch => set(state => {
    const next = { ...state.scenario, ...patch };
    if (patch.monthlyRequests !== undefined && patch.tasks === undefined) next.tasks = rebalanceTasks(next.tasks, next.monthlyRequests);
    return { scenario: next };
  }),
  selectTemplate: category => set({ scenario: createScenario(category) }),
  save: () => set(state => {
    const saved = [...state.saved.filter(item => item.id !== state.scenario.id), state.scenario].slice(-5);
    if (typeof window !== "undefined") localStorage.setItem(storageKey, JSON.stringify({ version:3, saved }).slice(0, 100_000));
    return { saved };
  }),
  restore: () => {
    if (typeof window === "undefined") return;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "null") as { version?: number; saved?: Scenario[] } | null;
      const scenario = parsed?.version === 3 ? parsed.saved?.at(-1) : undefined;
      if (scenario?.version === 3 && scenario.tasks.length <= 25) set({ scenario, saved: parsed?.saved?.slice(-5) ?? [] });
    } catch { localStorage.removeItem(storageKey); }
  },
  reset: () => set({ scenario: createScenario() })
}));
