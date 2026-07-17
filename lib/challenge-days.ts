type DayRowLike = {
  phone_done: boolean;
  life_done: boolean;
  tv_done: boolean;
};

export function isDayComplete(day?: DayRowLike) {
  return !!(day && day.phone_done && day.life_done && day.tv_done);
}

/** Kun ichidagi 3 bo'limdan nechtasi bajarilgan (0–3). */
export function dayProgressCount(day?: DayRowLike) {
  if (!day) return 0;
  return [day.phone_done, day.life_done, day.tv_done].filter(Boolean).length;
}

function toLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Challenge boshlangan kundan N-kun qachon ochilishini hisoblaydi. */
export function getDayUnlockDate(startedAt: string, dayNumber: number): Date {
  const start = toLocalDay(new Date(startedAt));
  start.setDate(start.getDate() + dayNumber - 1);
  return start;
}

/**
 * Bugungi kalendar kuni challenge ichida qaysi kunga to'g'ri keladi (1–40).
 * Challenge boshlanmagan bo'lsa 0 qaytaradi.
 */
export function getCalendarChallengeDay(
  startedAt: string,
  now = new Date()
): number {
  const start = toLocalDay(new Date(startedAt));
  const today = toLocalDay(now);
  if (today < start) return 0;

  const daysSinceStart = Math.floor(
    (today.getTime() - start.getTime()) / 86_400_000
  );
  return Math.min(Math.max(daysSinceStart + 1, 1), 40);
}

/**
 * Kun tahrirlash uchun ochiq bo'lishi uchun:
 * 1) Faqat bugungi kalendar kuniga mos challenge kuni (24 soatda 1 kun)
 * 2) N > 1 bo'lsa, oldingi kun to'liq bajarilgan bo'lishi kerak
 */
export function isDayUnlocked(
  dayNumber: number,
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): boolean {
  const todaysDay = getCalendarChallengeDay(startedAt);
  if (todaysDay === 0 || dayNumber !== todaysDay) return false;
  if (dayNumber === 1) return true;
  return isDayComplete(dMap[dayNumber - 1]);
}

/** Bajarilgan o'tgan kunlarni ko'rish mumkin; faqat bugungi kun tahrirlanadi. */
export function isDayViewable(
  dayNumber: number,
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): boolean {
  if (isDayUnlocked(dayNumber, startedAt, dMap)) return true;
  return isDayComplete(dMap[dayNumber]);
}

/** Hozirgi fokusdagi kun — bugungi kalendar kuniga mos challenge kuni. */
export function getCurrentDay(
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): number {
  const todaysDay = getCalendarChallengeDay(startedAt);
  if (todaysDay === 0) return 1;
  if (todaysDay >= 40 && isDayComplete(dMap[40])) return 40;
  return todaysDay;
}

export function formatUnlockDate(date: Date): string {
  return date.toLocaleDateString("uz-UZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Keyingi kun ertaga ochiladimi (bugun tugallangan bo'lsa). */
export function isUnlockTomorrow(unlockDate: Date, now = new Date()): boolean {
  const tomorrow = toLocalDay(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return unlockDate.getTime() === tomorrow.getTime();
}
