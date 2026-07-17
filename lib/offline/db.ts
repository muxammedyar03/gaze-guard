import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export type Challenge = {
  id: string;
  user_id: string;
  started_at: string;
  finished_at: string | null;
  is_active: boolean;
};

export type DayRow = {
  id: string;
  challenge_id: string;
  day_number: number;
  phone_done: boolean;
  life_done: boolean;
  tv_done: boolean;
  note: string;
  updated_at?: string;
};

export type DayMutationPayload = {
  challengeId: string;
  dayNumber: number;
  phoneDone?: boolean;
  lifeDone?: boolean;
  tvDone?: boolean;
  phoneNote?: string;
  lifeNote?: string;
  tvNote?: string;
};

export type OutboxItem = {
  id: string;
  createdAt: string;
  payload: DayMutationPayload;
};

interface GazeGuardDB extends DBSchema {
  meta: {
    key: string;
    value: Challenge | string | null;
  };
  days: {
    key: number;
    value: DayRow;
    indexes: { "by-challenge": string };
  };
  outbox: {
    key: string;
    value: OutboxItem;
  };
}

const DB_NAME = "gaze-guard-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<GazeGuardDB>> | null = null;

export function getDb() {
  if (typeof indexedDB === "undefined") {
    throw new Error("IndexedDB is not available");
  }
  if (!dbPromise) {
    dbPromise = openDB<GazeGuardDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta");
        }
        if (!db.objectStoreNames.contains("days")) {
          const days = db.createObjectStore("days", { keyPath: "day_number" });
          days.createIndex("by-challenge", "challenge_id");
        }
        if (!db.objectStoreNames.contains("outbox")) {
          db.createObjectStore("outbox", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function clearOfflineDb() {
  const db = await getDb();
  const tx = db.transaction(["meta", "days", "outbox"], "readwrite");
  await Promise.all([
    tx.objectStore("meta").clear(),
    tx.objectStore("days").clear(),
    tx.objectStore("outbox").clear(),
    tx.done,
  ]);
}

export async function saveChallengeCache(
  challenge: Challenge,
  days: DayRow[]
) {
  const db = await getDb();
  const tx = db.transaction(["meta", "days"], "readwrite");
  await tx.objectStore("meta").put(challenge, "challenge");
  await tx.objectStore("meta").put(new Date().toISOString(), "cached_at");
  await tx.objectStore("days").clear();
  for (const day of days) {
    await tx.objectStore("days").put(day);
  }
  await tx.done;
}

export async function getCachedChallenge(): Promise<Challenge | null> {
  const db = await getDb();
  const value = await db.get("meta", "challenge");
  return (value as Challenge | undefined) ?? null;
}

export async function getCachedDays(): Promise<DayRow[]> {
  const db = await getDb();
  return db.getAll("days");
}

export async function putCachedDay(day: DayRow) {
  const db = await getDb();
  await db.put("days", {
    ...day,
    updated_at: day.updated_at || new Date().toISOString(),
  });
}

export async function enqueueOutbox(payload: DayMutationPayload) {
  const db = await getDb();
  const item: OutboxItem = {
    id: `${payload.challengeId}-${payload.dayNumber}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    payload,
  };
  await db.put("outbox", item);
  return item;
}

export async function listOutbox(): Promise<OutboxItem[]> {
  const db = await getDb();
  const items = await db.getAll("outbox");
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function removeOutboxItem(id: string) {
  const db = await getDb();
  await db.delete("outbox", id);
}

export async function outboxCount(): Promise<number> {
  const db = await getDb();
  return db.count("outbox");
}
