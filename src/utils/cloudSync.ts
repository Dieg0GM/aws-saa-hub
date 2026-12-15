import { useEffect, useState } from 'react';
import { PLAYBOOKS } from '../data/playbooksMeta';

export type SyncStatus = 'synced' | 'saving' | 'offline';

export const STORAGE_KEYS = {
  readGuides: 'aws-saa-hub-read-guides',
  simHistory: 'saa-c03-history-v1',
  simDraft: 'saa-c03-draft-v1',
  simQStats: 'saa-c03-qstats-v1',
  simReviews: 'saa-c03-reviews-v1',
  lastRoute: 'aws-saa-hub-last-route',
  updatedAt: 'aws-saa-hub-updated-at',
} as const;

export interface CloudProgressPayload {
  version: number;
  updatedAt: number;
  readGuides: string[];
  simulator: {
    history: unknown[];
    draft: unknown | null;
    qstats: Record<string, unknown>;
    reviews: Record<string, unknown>;
  };
  playbooks: Record<string, string>;
  lastRoute: string;
}

const API_ENDPOINT = '/api/progress';
const DEBOUNCE_MS = 1500;
const PLAYBOOK_PREFIXES = PLAYBOOKS.map((pb) => `${pb.storagePrefix}:`);

let currentStatus: SyncStatus = typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced';
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let hasPendingPush = false;
let initialized = false;
let initialPullDone = false;
let isApplyingRemote = false;

const statusListeners = new Set<(status: SyncStatus) => void>();
const dataListeners = new Set<() => void>();

function setSyncStatus(next: SyncStatus) {
  if (currentStatus === next) return;
  currentStatus = next;
  statusListeners.forEach((fn) => fn(next));
}

function emitDataChanged() {
  dataListeners.forEach((fn) => fn());
}

export function getSyncStatus(): SyncStatus {
  return currentStatus;
}

export function isPlaybookStorageKey(key: string): boolean {
  return PLAYBOOK_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function getLocalUpdatedAt(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.updatedAt);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function setLocalUpdatedAt(ts: number) {
  try {
    localStorage.setItem(STORAGE_KEYS.updatedAt, String(ts));
  } catch {
    // ignore storage errors
  }
}

export function getLastVisitedRoute(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.lastRoute) || '';
  } catch {
    return '';
  }
}

export function saveLastVisitedRoute(route: string) {
  if (!route) return;
  const prev = getLastVisitedRoute();
  if (prev === route) return;
  try {
    localStorage.setItem(STORAGE_KEYS.lastRoute, route);
  } catch {
    // ignore
  }
  notifyProgressChanged();
}

export function collectLocalProgress(): CloudProgressPayload {
  const playbooks: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && isPlaybookStorageKey(key)) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          playbooks[key] = val;
        }
      }
    }
  } catch {
    // ignore
  }

  return {
    version: 1,
    updatedAt: getLocalUpdatedAt(),
    readGuides: readJson<string[]>(STORAGE_KEYS.readGuides, []),
    simulator: {
      history: readJson<unknown[]>(STORAGE_KEYS.simHistory, []),
      draft: readJson<unknown | null>(STORAGE_KEYS.simDraft, null),
      qstats: readJson<Record<string, unknown>>(STORAGE_KEYS.simQStats, {}),
      reviews: readJson<Record<string, unknown>>(STORAGE_KEYS.simReviews, {}),
    },
    playbooks,
    lastRoute: getLastVisitedRoute(),
  };
}

function hasAnyLocalProgress(payload: CloudProgressPayload): boolean {
  return (
    payload.readGuides.length > 0 ||
    payload.simulator.history.length > 0 ||
    payload.simulator.draft !== null ||
    Object.keys(payload.simulator.qstats).length > 0 ||
    Object.keys(payload.simulator.reviews).length > 0 ||
    Object.keys(payload.playbooks).length > 0 ||
    (payload.lastRoute !== '' && payload.lastRoute !== '/')
  );
}

export function applyRemoteProgress(remote: Partial<CloudProgressPayload>) {
  isApplyingRemote = true;
  try {
    if (Array.isArray(remote.readGuides)) {
      localStorage.setItem(STORAGE_KEYS.readGuides, JSON.stringify(remote.readGuides));
    }

    if (remote.simulator && typeof remote.simulator === 'object') {
      if (Array.isArray(remote.simulator.history)) {
        localStorage.setItem(STORAGE_KEYS.simHistory, JSON.stringify(remote.simulator.history));
      }
      if (remote.simulator.draft === null) {
        localStorage.removeItem(STORAGE_KEYS.simDraft);
      } else if (remote.simulator.draft !== undefined) {
        localStorage.setItem(STORAGE_KEYS.simDraft, JSON.stringify(remote.simulator.draft));
      }
      if (remote.simulator.qstats && typeof remote.simulator.qstats === 'object') {
        localStorage.setItem(STORAGE_KEYS.simQStats, JSON.stringify(remote.simulator.qstats));
      }
      if (remote.simulator.reviews && typeof remote.simulator.reviews === 'object') {
        localStorage.setItem(STORAGE_KEYS.simReviews, JSON.stringify(remote.simulator.reviews));
      }
    }

    if (remote.playbooks && typeof remote.playbooks === 'object') {
      const existingPlaybookKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && isPlaybookStorageKey(key)) {
          existingPlaybookKeys.push(key);
        }
      }
      for (const key of existingPlaybookKeys) {
        if (!(key in remote.playbooks)) {
          localStorage.removeItem(key);
        }
      }
      for (const [key, val] of Object.entries(remote.playbooks)) {
        if (isPlaybookStorageKey(key) && typeof val === 'string') {
          localStorage.setItem(key, val);
        }
      }
    }

    if (typeof remote.lastRoute === 'string') {
      if (remote.lastRoute) {
        localStorage.setItem(STORAGE_KEYS.lastRoute, remote.lastRoute);
      } else {
        localStorage.removeItem(STORAGE_KEYS.lastRoute);
      }
    }

    if (typeof remote.updatedAt === 'number' && remote.updatedAt > 0) {
      setLocalUpdatedAt(remote.updatedAt);
    }
  } catch {
    // ignore storage quota errors
  } finally {
    isApplyingRemote = false;
  }

  emitDataChanged();
}

export async function pushProgressToCloud(keepalive = false): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setSyncStatus('offline');
    return false;
  }

  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  hasPendingPush = false;
  setSyncStatus('saving');

  const payload = collectLocalProgress();
  if (!payload.updatedAt) {
    payload.updatedAt = Date.now();
    setLocalUpdatedAt(payload.updatedAt);
  }

  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive,
    });

    if (!res.ok) {
      setSyncStatus('offline');
      hasPendingPush = true;
      return false;
    }

    setSyncStatus('synced');
    return true;
  } catch {
    setSyncStatus('offline');
    hasPendingPush = true;
    return false;
  }
}

export function notifyProgressChanged() {
  if (isApplyingRemote) return;

  setLocalUpdatedAt(Date.now());
  hasPendingPush = true;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setSyncStatus('offline');
    return;
  }

  setSyncStatus('saving');

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void pushProgressToCloud();
  }, DEBOUNCE_MS);
}

export async function pullProgressFromCloud(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setSyncStatus('offline');
    initialPullDone = true;
    return;
  }

  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'GET',
      cache: 'no-store',
    });

    if (!res.ok) {
      setSyncStatus('offline');
      initialPullDone = true;
      return;
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      setSyncStatus('offline');
      initialPullDone = true;
      return;
    }

    const remote = (await res.json()) as Partial<CloudProgressPayload>;
    const remoteUpdatedAt =
      remote && typeof remote.updatedAt === 'number' && Number.isFinite(remote.updatedAt)
        ? remote.updatedAt
        : 0;
    const localUpdatedAt = getLocalUpdatedAt();

    if (remoteUpdatedAt > localUpdatedAt) {
      applyRemoteProgress(remote);
      setSyncStatus('synced');
    } else if (localUpdatedAt > remoteUpdatedAt) {
      await pushProgressToCloud();
    } else if (remoteUpdatedAt === 0 && hasAnyLocalProgress(collectLocalProgress())) {
      setLocalUpdatedAt(Date.now());
      await pushProgressToCloud();
    } else {
      setSyncStatus('synced');
    }
  } catch {
    setSyncStatus('offline');
  } finally {
    initialPullDone = true;
  }
}

export function isInitialPullDone(): boolean {
  return initialPullDone;
}

export function initCloudSync(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  void pullProgressFromCloud();

  window.addEventListener('online', () => {
    if (hasPendingPush) {
      void pushProgressToCloud();
    } else {
      void pullProgressFromCloud();
    }
  });

  window.addEventListener('offline', () => {
    setSyncStatus('offline');
  });

  // Detect localStorage mutations from same-origin playbook iframes or other tabs
  window.addEventListener('storage', (e) => {
    if (!e.key) return;
    if (isPlaybookStorageKey(e.key)) {
      emitDataChanged();
      notifyProgressChanged();
    } else if (
      e.key === STORAGE_KEYS.readGuides ||
      e.key === STORAGE_KEYS.simHistory ||
      e.key === STORAGE_KEYS.simDraft ||
      e.key === STORAGE_KEYS.simQStats ||
      e.key === STORAGE_KEYS.simReviews ||
      e.key === STORAGE_KEYS.lastRoute
    ) {
      emitDataChanged();
    }
  });

  window.addEventListener('pagehide', () => {
    if (hasPendingPush) {
      void pushProgressToCloud(true);
    }
  });
}

export function subscribeSyncStatus(listener: (status: SyncStatus) => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

export function subscribeCloudProgress(listener: () => void): () => void {
  dataListeners.add(listener);
  return () => {
    dataListeners.delete(listener);
  };
}

export function useCloudSyncStatus(): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>(() => getSyncStatus());

  useEffect(() => {
    setStatus(getSyncStatus());
    return subscribeSyncStatus(setStatus);
  }, []);

  return status;
}

export function useCloudProgressVersion(): number {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    return subscribeCloudProgress(() => {
      setVersion((v) => v + 1);
    });
  }, []);

  return version;
}
