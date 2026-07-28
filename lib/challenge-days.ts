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

/** N-kun uchun kalendar sanasi yetganmi. */
export function hasCalendarDateReached(
  startedAt: string,
  dayNumber: number,
  now = new Date()
): boolean {
  const today = toLocalDay(now);
  const unlockDate = getDayUnlockDate(startedAt, dayNumber);
  return today >= unlockDate;
}

/**
 * Kun tahrirlash uchun ochiq bo'lishi uchun:
 * 1) Kalendar sanasi yetgan bo'lishi kerak (qoldirilgan kunlarni to'ldirish mumkin)
 * 2) N > 1 bo'lsa, oldingi kun to'liq bajarilgan bo'lishi kerak
 * Kelajakdagi kunlar (kalendar sanasi yetmagan) ochilmaydi.
 */
export function isDayUnlocked(
  dayNumber: number,
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): boolean {
  if (!hasCalendarDateReached(startedAt, dayNumber)) return false;
  if (dayNumber === 1) return true;
  return isDayComplete(dMap[dayNumber - 1]);
}

/** Tahrirlash yoki ko'rish mumkin bo'lgan kunlar. */
export function isDayViewable(
  dayNumber: number,
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): boolean {
  if (isDayUnlocked(dayNumber, startedAt, dMap)) return true;
  return isDayComplete(dMap[dayNumber]);
}

/** Hozirgi fokus — kalendar oralig'idagi birinchi tugallanmagan kun. */
export function getCurrentDay(
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): number {
  const calendarDay = getCalendarChallengeDay(startedAt);
  if (calendarDay === 0) return 1;

  for (let n = 1; n <= calendarDay; n++) {
    if (!isDayComplete(dMap[n])) return n;
  }

  if (calendarDay >= 40 && isDayComplete(dMap[40])) return 40;
  return calendarDay;
}

/** Kalendar oralig'idagi qoldirilgan (tugallanmagan) kunlar soni. */
export function getMissedDayCount(
  startedAt: string,
  dMap: Record<number, DayRowLike | undefined>
): number {
  const calendarDay = getCalendarChallengeDay(startedAt);
  if (calendarDay === 0) return 0;

  let missed = 0;
  for (let n = 1; n <= calendarDay; n++) {
    if (!isDayComplete(dMap[n])) missed++;
  }
  return missed;
}

export function formatUnlockDate(date: Date): string {
  return date.toLocaleDateString("uz-UZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Keyingi kun ertaga ochiladimi (kalendar sanasi yetmagan). */
export function isUnlockTomorrow(unlockDate: Date, now = new Date()): boolean {
  const tomorrow = toLocalDay(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return unlockDate.getTime() === tomorrow.getTime();
}
