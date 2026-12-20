"use client";

import { create } from "zustand";
import type { AIMessage, Contact, SavedCircuit, UserPreferences } from "@/types";
import {
  contactListSchema,
  contactSchema,
  preferencesSchema,
  savedCircuitListSchema,
  savedCircuitSchema,
} from "@/lib/validation/schemas";
import { createId, safeJsonParse } from "@/lib/utils";

const STORAGE_KEYS = {
  contacts: "qubitx.contacts.v1",
  preferences: "qubitx.preferences.v1",
  circuits: "qubitx.circuits.v1",
  aiHistory: "qubitx.ai_history.v1",
  recordedTxs: "qubitx.wallet_txs.v1",
} as const;

export interface RecordedWalletTx {
  hash: `0x${string}`;
  from: `0x${string}`;
  to: `0x${string}` | null;
  valueWei: string;
  timestamp: number; // unix seconds
  status: "pending" | "success" | "failed";
  kind: "send" | "swap" | "approve" | "wrap";
  summary: string;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  reducedMotion: false,
  highContrast: false,
  customRpcUrl: "",
  saveAiHistory: true,
  autoRefreshSeconds: 20,
};

interface AppStore {
  hydrated: boolean;
  contacts: Contact[];
  preferences: UserPreferences;
  savedCircuits: SavedCircuit[];
  recordedTxs: RecordedWalletTx[];
  aiDrawerOpen: boolean;
  aiMessages: AIMessage[];
  hydrate: () => void;

  // Contacts CRUD
  addContact: (input: { name: string; address: string; note?: string }) => {
    ok: boolean;
    error?: string;
    contact?: Contact;
  };
  updateContact: (
    id: string,
    input: { name: string; address: string; note?: string }
  ) => { ok: boolean; error?: string };
  deleteContact: (id: string) => void;

  // Recorded Wallet Transactions (real hashes submitted via QubitX, persisted across refresh)
  recordTx: (tx: RecordedWalletTx) => void;
  updateRecordedTxStatus: (hash: string, status: RecordedWalletTx["status"]) => void;

  // Preferences
  updatePreferences: (patch: Partial<UserPreferences>) => { ok: boolean; error?: string };

  // Quantum Circuits
  saveCircuit: (circuit: Omit<SavedCircuit, "id" | "updatedAt">) => { ok: boolean; error?: string };
  deleteCircuit: (id: string) => void;

  // AI Drawer & messages
  setAiDrawerOpen: (open: boolean) => void;
  toggleAiDrawer: () => void;
  addAiMessage: (msg: AIMessage) => void;
  updateAiMessageTx: (messageId: string, patch: Partial<NonNullable<AIMessage["txPreview"]>>) => void;
  clearAiMessages: () => void;
}

function persist(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled; fail gracefully
  }
}

export const useAppStore = create<AppStore>((set, get) => ({
  hydrated: false,
  contacts: [],
  preferences: DEFAULT_PREFERENCES,
  savedCircuits: [],
  recordedTxs: [],
  aiDrawerOpen: false,
  aiMessages: [],

  hydrate: () => {
    if (typeof window === "undefined" || get().hydrated) return;

    const rawContacts = safeJsonParse<unknown>(window.localStorage.getItem(STORAGE_KEYS.contacts), []);
    const parsedContacts = contactListSchema.safeParse(rawContacts);
    const contacts = parsedContacts.success ? parsedContacts.data : [];

    const rawPrefs = safeJsonParse<unknown>(window.localStorage.getItem(STORAGE_KEYS.preferences), {});
    const parsedPrefs = preferencesSchema.safeParse(rawPrefs);
    const preferences = parsedPrefs.success ? parsedPrefs.data : DEFAULT_PREFERENCES;

    const rawCircuits = safeJsonParse<unknown>(window.localStorage.getItem(STORAGE_KEYS.circuits), []);
    const parsedCircuits = savedCircuitListSchema.safeParse(rawCircuits);
    const savedCircuits = parsedCircuits.success ? parsedCircuits.data : [];

    const rawTxs = safeJsonParse<unknown>(window.localStorage.getItem(STORAGE_KEYS.recordedTxs), []);
    const recordedTxs: RecordedWalletTx[] = Array.isArray(rawTxs)
      ? rawTxs.filter(
          (t): t is RecordedWalletTx =>
            Boolean(t && typeof t === "object" && typeof (t as RecordedWalletTx).hash === "string")
        )
      : [];

    let aiMessages: AIMessage[] = [];
    if (preferences.saveAiHistory) {
      const rawHistory = safeJsonParse<unknown>(window.localStorage.getItem(STORAGE_KEYS.aiHistory), []);
      if (Array.isArray(rawHistory)) {
        aiMessages = rawHistory.slice(-40) as AIMessage[];
      }
    }

    set({ hydrated: true, contacts, preferences, savedCircuits, recordedTxs, aiMessages });
  },

  addContact: (input) => {
    const now = Date.now();
    const candidate = {
      id: createId("ct"),
      name: input.name,
      address: input.address,
      note: input.note?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    const parsed = contactSchema.safeParse(candidate);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid contact." };
    }
    const existing = get().contacts.find(
      (c) => c.address.toLowerCase() === parsed.data.address.toLowerCase()
    );
    if (existing) {
      return { ok: false, error: `Address is already saved as "${existing.name}".` };
    }
    const next = [parsed.data, ...get().contacts];
    set({ contacts: next });
    persist(STORAGE_KEYS.contacts, next);
    return { ok: true, contact: parsed.data };
  },

  updateContact: (id, input) => {
    const target = get().contacts.find((c) => c.id === id);
    if (!target) return { ok: false, error: "Contact not found." };
    const candidate = {
      ...target,
      name: input.name,
      address: input.address,
      note: input.note?.trim() || undefined,
      updatedAt: Date.now(),
    };
    const parsed = contactSchema.safeParse(candidate);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid contact." };
    }
    const duplicate = get().contacts.find(
      (c) => c.id !== id && c.address.toLowerCase() === parsed.data.address.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: `Address is already saved as "${duplicate.name}".` };
    }
    const next = get().contacts.map((c) => (c.id === id ? parsed.data : c));
    set({ contacts: next });
    persist(STORAGE_KEYS.contacts, next);
    return { ok: true };
  },

  deleteContact: (id) => {
    const next = get().contacts.filter((c) => c.id !== id);
    set({ contacts: next });
    persist(STORAGE_KEYS.contacts, next);
  },

  recordTx: (tx) => {
    const existing = get().recordedTxs;
    const withoutDup = existing.filter((t) => t.hash.toLowerCase() !== tx.hash.toLowerCase());
    const next = [tx, ...withoutDup].slice(0, 100);
    set({ recordedTxs: next });
    persist(STORAGE_KEYS.recordedTxs, next);
  },

  updateRecordedTxStatus: (hash, status) => {
    const next = get().recordedTxs.map((t) =>
      t.hash.toLowerCase() === hash.toLowerCase() ? { ...t, status } : t
    );
    set({ recordedTxs: next });
    persist(STORAGE_KEYS.recordedTxs, next);
  },

  updatePreferences: (patch) => {
    const merged = { ...get().preferences, ...patch };
    const parsed = preferencesSchema.safeParse(merged);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid preference value." };
    }
    set({ preferences: parsed.data });
    persist(STORAGE_KEYS.preferences, parsed.data);
    if (!parsed.data.saveAiHistory && typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEYS.aiHistory);
    }
    return { ok: true };
  },

  saveCircuit: (circuit) => {
    const candidate = {
      ...circuit,
      id: createId("circ"),
      updatedAt: Date.now(),
    };
    const parsed = savedCircuitSchema.safeParse(candidate);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid circuit configuration." };
    }
    const next = [parsed.data, ...get().savedCircuits].slice(0, 20);
    set({ savedCircuits: next });
    persist(STORAGE_KEYS.circuits, next);
    return { ok: true };
  },

  deleteCircuit: (id) => {
    const next = get().savedCircuits.filter((c) => c.id !== id);
    set({ savedCircuits: next });
    persist(STORAGE_KEYS.circuits, next);
  },

  setAiDrawerOpen: (open) => set({ aiDrawerOpen: open }),
  toggleAiDrawer: () => set((s) => ({ aiDrawerOpen: !s.aiDrawerOpen })),

  addAiMessage: (msg) => {
    const next = [...get().aiMessages, msg].slice(-40);
    set({ aiMessages: next });
    if (get().preferences.saveAiHistory) {
      persist(STORAGE_KEYS.aiHistory, next);
    }
  },

  updateAiMessageTx: (messageId, patch) => {
    const next = get().aiMessages.map((m) =>
      m.id === messageId && m.txPreview
        ? { ...m, txPreview: { ...m.txPreview, ...patch } }
        : m
    );
    set({ aiMessages: next });
    if (get().preferences.saveAiHistory) {
      persist(STORAGE_KEYS.aiHistory, next);
    }
  },

  clearAiMessages: () => {
    set({ aiMessages: [] });
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEYS.aiHistory);
    }
  },
}));
