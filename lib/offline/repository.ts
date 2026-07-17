import {
  enqueueOutbox,
  getCachedChallenge,
  getCachedDays,
  listOutbox,
  putCachedDay,
  removeOutboxItem,
  saveChallengeCache,
  type Challenge,
  type DayMutationPayload,
  type DayRow,
} from "./db";
import { isOnline } from "./network";
import {
  parseDayNotes,
  serializeDayNotes,
  setCategoryNote,
} from "@/lib/day-notes";
import { isDayUnlocked } from "@/lib/challenge-days";

export type SyncStatus = "idle" | "syncing" | "offline" | "error";

export type HydrateResult = {
  challenge: Challenge | null;
  days: DayRow[];
  fromCache: boolean;
  online: boolean;
  pendingCount: number;
};

function applyPayloadToDay(
  existing: DayRow | undefined,
  payload: DayMutationPayload,
  challengeId: string
): DayRow {
  const base: DayRow = existing || {
    id: `local-${payload.dayNumber}`,
    challenge_id: challengeId,
    day_number: payload.dayNumber,
    phone_done: false,
    life_done: false,
    tv_done: false,
    note: "",
  };

  const next: DayRow = {
    ...base,
    challenge_id: challengeId,
    updated_at: new Date().toISOString(),
  };

  if (typeof payload.phoneDone === "boolean") next.phone_done = payload.phoneDone;
  if (typeof payload.lifeDone === "boolean") next.life_done = payload.lifeDone;
  if (typeof payload.tvDone === "boolean") next.tv_done = payload.tvDone;

  const hasNotes =
    typeof payload.phoneNote === "string" ||
    typeof payload.lifeNote === "string" ||
    typeof payload.tvNote === "string";

  if (hasNotes) {
    let notes = parseDayNotes(next.note);
    if (typeof payload.phoneNote === "string") {
      notes = setCategoryNote(notes, "phone", payload.phoneNote);
    }
    if (typeof payload.lifeNote === "string") {
      notes = setCategoryNote(notes, "life", payload.lifeNote);
    }
    if (typeof payload.tvNote === "string") {
      notes = setCategoryNote(notes, "tv", payload.tvNote);
    }
    next.note = serializeDayNotes(notes);
  }

  return next;
}

async function fetchRemoteChallenge(): Promise<{
  challenge: Challenge;
  days: DayRow[];
} | null> {
  const res = await fetch("/api/challenge");
  if (res.status === 401) return null;
  if (!res.ok) throw new Error("load failed");
  const json = await res.json();
  return {
    challenge: json.challenge,
    days: (json.days || []) as DayRow[],
  };
}

async function postDayMutation(payload: DayMutationPayload): Promise<DayRow> {
  const res = await fetch("/api/challenge/day", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "save failed");
  }
  const json = await res.json();
  return json.day as DayRow;
}

/** Flush pending mutations, then refresh from server (last-write-wins via outbox order). */
export async function flushOutbox(): Promise<{ flushed: number; errors: number }> {
  const items = await listOutbox();
  let flushed = 0;
  let errors = 0;

  for (const item of items) {
    try {
      const day = await postDayMutation(item.payload);
      await putCachedDay(day);
      await removeOutboxItem(item.id);
      flushed += 1;
    } catch {
      errors += 1;
      // Stop on first failure so order is preserved; retry later.
      break;
    }
  }

  return { flushed, errors };
}

export async function syncFromServer(): Promise<HydrateResult> {
  const online = await isOnline();
  if (!online) {
    const challenge = await getCachedChallenge();
    const days = await getCachedDays();
    const pending = await listOutbox();
    return {
      challenge,
      days: days.sort((a, b) => a.day_number - b.day_number),
      fromCache: true,
      online: false,
      pendingCount: pending.length,
    };
  }

  await flushOutbox();

  const remote = await fetchRemoteChallenge();
  if (!remote) {
    const challenge = await getCachedChallenge();
    const days = await getCachedDays();
    const pending = await listOutbox();
    return {
      challenge,
      days: days.sort((a, b) => a.day_number - b.day_number),
      fromCache: true,
      online: true,
      pendingCount: pending.length,
    };
  }

  await saveChallengeCache(remote.challenge, remote.days);
  const pending = await listOutbox();

  return {
    challenge: remote.challenge,
    days: remote.days.sort((a, b) => a.day_number - b.day_number),
    fromCache: false,
    online: true,
    pendingCount: pending.length,
  };
}

/** Show cache immediately, then sync when possible. */
export async function hydrate(): Promise<HydrateResult> {
  const cachedChallenge = await getCachedChallenge();
  const cachedDays = await getCachedDays();
  const online = await isOnline();

  if (cachedChallenge) {
    // Background sync — caller may also call syncFromServer.
    if (online) {
      try {
        return await syncFromServer();
      } catch {
        const pending = await listOutbox();
        return {
          challenge: cachedChallenge,
          days: cachedDays.sort((a, b) => a.day_number - b.day_number),
          fromCache: true,
          online,
          pendingCount: pending.length,
        };
      }
    }

    const pending = await listOutbox();
    return {
      challenge: cachedChallenge,
      days: cachedDays.sort((a, b) => a.day_number - b.day_number),
      fromCache: true,
      online: false,
      pendingCount: pending.length,
    };
  }

  if (!online) {
    return {
      challenge: null,
      days: [],
      fromCache: true,
      online: false,
      pendingCount: 0,
    };
  }

  return syncFromServer();
}

export async function applyLocalMutation(
  payload: DayMutationPayload
): Promise<{ day: DayRow; challenge: Challenge }> {
  const challenge = await getCachedChallenge();
  if (!challenge) {
    throw new Error("No cached challenge");
  }

  const days = await getCachedDays();
  const dayMap: Record<
    number,
    { phone_done: boolean; life_done: boolean; tv_done: boolean }
  > = {};
  for (const d of days) {
    dayMap[d.day_number] = d;
  }

  if (!isDayUnlocked(payload.dayNumber, challenge.started_at, dayMap)) {
    throw new Error("Bu kun hali ochilmagan");
  }

  const existing = days.find((d) => d.day_number === payload.dayNumber);
  const next = applyPayloadToDay(existing, payload, challenge.id);
  await putCachedDay(next);
  const queued = await enqueueOutbox(payload);

  const online = await isOnline();
  if (online) {
    try {
      const saved = await postDayMutation(payload);
      await putCachedDay(saved);
      await removeOutboxItem(queued.id);
      return { day: saved, challenge };
    } catch {
      // Keep outbox item for later sync.
    }
  }

  return { day: next, challenge };
}

export async function getPendingCount() {
  return (await listOutbox()).length;
}
