"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { ChevronLeft, Menu } from "lucide-react";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import LogoutButton from "@/components/LogoutButton";
import FloatingIsland from "@/components/FloatingIsland";
import Confetti from "@/components/Confetti";
import {
  getCategoryNote,
  parseDayNotes,
} from "@/lib/day-notes";
import {
  getCalendarChallengeDay,
  getCurrentDay,
  getDayUnlockDate,
  formatUnlockDate,
  isDayComplete,
  isDayUnlocked,
  isDayViewable,
  isUnlockTomorrow,
  dayProgressCount,
} from "@/lib/challenge-days";
import {
  applyLocalMutation,
  getPendingCount,
  hydrate,
  subscribeNetwork,
  syncFromServer,
  type Challenge,
  type DayRow,
} from "@/lib/offline";

const CATEGORIES = [
  {
    key: "phone_done" as const,
    label: "Telefon",
    field: "phoneDone" as const,
    noteField: "phoneNote" as const,
    noteKey: "phone" as const,
  },
  {
    key: "life_done" as const,
    label: "Real hayot",
    field: "lifeDone" as const,
    noteField: "lifeNote" as const,
    noteKey: "life" as const,
  },
  {
    key: "tv_done" as const,
    label: "Televizor",
    field: "tvDone" as const,
    noteField: "tvNote" as const,
    noteKey: "tv" as const,
  },
];

const MOTIVATION = [
  "Ko'zni tiyish — qalbni tiyishning boshlanishi.",
  "Bugungi sabring ertangi tinchliging.",
  "Har bir tiyilgan nazar — bir qadam yaqinlik.",
  "Kichik g'alabalar katta o'zgarishni yasaydi.",
  "Sen ko'raolganingdan emas, ko'rmay qo'yganingdan kuchlisan.",
];

function motivationFor(day: number) {
  return MOTIVATION[(day - 1) % MOTIVATION.length];
}

function dayMap(days: DayRow[]): Record<number, DayRow | undefined> {
  const map: Record<number, DayRow | undefined> = {};
  for (const d of days) map[d.day_number] = d;
  return map;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("uz-UZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

type View = "home" | "day";
type SyncUi = "idle" | "syncing" | "offline" | "pending";

export default function ChallengeTracker() {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [days, setDays] = useState<DayRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("home");
  const [selectedDay, setSelectedDay] = useState(1);
  const [showConfetti, setShowConfetti] = useState(false);
  const [savingDay, setSavingDay] = useState<number | null>(null);
  const [savingNote, setSavingNote] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncUi, setSyncUi] = useState<SyncUi>("idle");
  const [pendingCount, setPendingCount] = useState(0);
  const dayListRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);

  const applyHydrate = useCallback(
    (result: Awaited<ReturnType<typeof hydrate>>) => {
      setChallenge(result.challenge);
      setDays(result.days);
      setPendingCount(result.pendingCount);
      if (!result.online) {
        setSyncUi("offline");
      } else if (result.pendingCount > 0) {
        setSyncUi("pending");
      } else {
        setSyncUi("idle");
      }
    },
    []
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await hydrate();
      applyHydrate(result);
      if (!result.challenge && !result.fromCache) {
        setError("Ma'lumotlarni yuklashda xatolik. Sahifani yangilang.");
      } else if (!result.challenge && result.fromCache && !result.online) {
        setError("Oflayn. Avval internet bilan kiring, keyin offline ishlaydi.");
      } else {
        setError(null);
      }
    } catch {
      setError("Ma'lumotlarni yuklashda xatolik. Sahifani yangilang.");
    } finally {
      setLoading(false);
    }
  }, [applyHydrate]);

  const runSync = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncUi("syncing");
    try {
      const result = await syncFromServer();
      applyHydrate(result);
      setError(null);
    } catch {
      setSyncUi("pending");
    } finally {
      syncingRef.current = false;
    }
  }, [applyHydrate]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const unsub = subscribeNetwork((online) => {
      if (online) {
        runSync();
      } else {
        setSyncUi("offline");
      }
    });
    return unsub;
  }, [runSync]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener("appStateChange", ({ isActive }) => {
      if (isActive) runSync();
    }).then((h) => {
      handle = h;
    });
    return () => {
      handle?.remove();
    };
  }, [runSync]);

  const dMap = dayMap(days);
  const completedDays = Object.values(dMap).filter(isDayComplete).length;
  const startedAt = challenge?.started_at ?? new Date().toISOString();
  const currentDay = getCurrentDay(startedAt, dMap);

  useEffect(() => {
    if (view !== "home" || !dayListRef.current) return;
    const active = dayListRef.current.querySelector(`[data-day="${currentDay}"]`);
    active?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [currentDay, view, days]);

  const checkUnlocked = (dayNumber: number) =>
    isDayUnlocked(dayNumber, startedAt, dMap);

  const checkViewable = (dayNumber: number) =>
    isDayViewable(dayNumber, startedAt, dMap);

  async function toggleCategory(
    dayNumber: number,
    key: (typeof CATEGORIES)[number]["key"],
    field: (typeof CATEGORIES)[number]["field"]
  ) {
    if (!challenge || !checkUnlocked(dayNumber)) return;

    const current = dMap[dayNumber];
    const nextValue = !(current ? current[key] : false);

    const optimistic: DayRow = {
      id: current?.id || `temp-${dayNumber}`,
      challenge_id: challenge.id,
      day_number: dayNumber,
      phone_done: current?.phone_done ?? false,
      life_done: current?.life_done ?? false,
      tv_done: current?.tv_done ?? false,
      note: current?.note ?? "",
      [key]: nextValue,
    } as DayRow;

    setDays((prev) => {
      const others = prev.filter((d) => d.day_number !== dayNumber);
      return [...others, optimistic].sort((a, b) => a.day_number - b.day_number);
    });

    setSavingDay(dayNumber);
    try {
      const { day } = await applyLocalMutation({
        challengeId: challenge.id,
        dayNumber,
        [field]: nextValue,
      });
      setDays((prev) => {
        const others = prev.filter((d) => d.day_number !== dayNumber);
        return [...others, day].sort((a, b) => a.day_number - b.day_number);
      });
      setPendingCount(await getPendingCount());
      setError(null);
      const pending = await getPendingCount();
      if (pending > 0) setSyncUi("pending");
    } catch {
      setError("Saqlashda xatolik. O'zgarish lokal saqlandi yoki qayta urinib ko'ring.");
      load();
    } finally {
      setSavingDay(null);
    }
  }

  async function saveCategoryNote(
    dayNumber: number,
    noteKey: "phone" | "life" | "tv",
    noteField: "phoneNote" | "lifeNote" | "tvNote",
    value: string
  ) {
    if (!challenge || !checkUnlocked(dayNumber)) return;

    const current = dMap[dayNumber];
    const existingNotes = parseDayNotes(current?.note);
    const optimisticNote = JSON.stringify({ ...existingNotes, [noteKey]: value });

    const optimistic: DayRow = {
      id: current?.id || `temp-${dayNumber}`,
      challenge_id: challenge.id,
      day_number: dayNumber,
      phone_done: current?.phone_done ?? false,
      life_done: current?.life_done ?? false,
      tv_done: current?.tv_done ?? false,
      note: optimisticNote,
    };

    setDays((prev) => {
      const others = prev.filter((d) => d.day_number !== dayNumber);
      return [...others, optimistic].sort((a, b) => a.day_number - b.day_number);
    });

    const saveKey = `${dayNumber}-${noteKey}`;
    setSavingNote(saveKey);
    try {
      const { day } = await applyLocalMutation({
        challengeId: challenge.id,
        dayNumber,
        [noteField]: value,
      });
      setDays((prev) => {
        const others = prev.filter((d) => d.day_number !== dayNumber);
        return [...others, day].sort((a, b) => a.day_number - b.day_number);
      });
      setPendingCount(await getPendingCount());
      setError(null);
      const pending = await getPendingCount();
      if (pending > 0) setSyncUi("pending");
    } catch {
      setError("Izoh lokal saqlandi. Internet qaytganda sinxronlanadi.");
    } finally {
      setSavingNote(null);
    }
  }

  function openDay(dayNumber: number) {
    if (!checkViewable(dayNumber)) return;
    setSelectedDay(dayNumber);
    setView("day");
  }

  function handleReward() {
    const day = dMap[selectedDay];
    if (!isDayComplete(day)) return;
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  }

  const syncLabel =
    syncUi === "offline"
      ? "Oflayn"
      : syncUi === "syncing"
      ? "Sinxronlanmoqda…"
      : syncUi === "pending"
      ? `Kutilmoqda (${pendingCount})`
      : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-slate-500 tracking-wide">Yuklanmoqda...</p>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="flex items-center justify-center py-24 px-6">
        <p className="text-sm text-red-500 text-center">
          {error || "Ma'lumot topilmadi."}
        </p>
      </div>
    );
  }

  // Kun detali — ikkinchi rasm uslubi
  if (view === "day") {
    const day = dMap[selectedDay];
    const allDone = isDayComplete(day);
    const editable = checkUnlocked(selectedDay);
    const isSaving = savingDay === selectedDay;
    const startDate = getDayUnlockDate(challenge.started_at, selectedDay);

    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Confetti active={showConfetti} />

        <header className="px-5 pt-6 pb-4">
          <button
            onClick={() => setView("home")}
            className="flex items-center gap-1 text-slate-700 mb-4 -ml-1"
            aria-label="Orqaga"
          >
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-xl font-semibold text-slate-900 text-center">
            {selectedDay}-kun
          </h1>
          <p className="text-sm text-slate-400 text-center mt-1">
            {formatDate(startDate.toISOString())}
          </p>
        </header>

        <div className="flex-1 px-5">
          {CATEGORIES.map(({ key, label, field, noteField, noteKey }, idx) => {
            const done = day ? day[key] : false;
            const notes = parseDayNotes(day?.note);
            const categoryNote = getCategoryNote(notes, noteKey);
            const isNoteSaving = savingNote === `${selectedDay}-${noteKey}`;

            return (
              <div key={key}>
                <div className="flex items-start justify-between py-5 gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900">{label}</p>
                    <p className="text-sm text-slate-400 mt-0.5">
                      {done ? "Men buni bajardim" : "Men buni bajarmadim"}
                    </p>
                    <input
                      type="text"
                      value={categoryNote}
                      onChange={(e) => {
                        const value = e.target.value;
                        const currentDay = dMap[selectedDay];
                        const existingNotes = parseDayNotes(currentDay?.note);
                        const updatedNote = JSON.stringify({
                          ...existingNotes,
                          [noteKey]: value,
                        });
                        const optimistic: DayRow = {
                          id: currentDay?.id || `temp-${selectedDay}`,
                          challenge_id: challenge!.id,
                          day_number: selectedDay,
                          phone_done: currentDay?.phone_done ?? false,
                          life_done: currentDay?.life_done ?? false,
                          tv_done: currentDay?.tv_done ?? false,
                          note: updatedNote,
                        };
                        setDays((prev) => {
                          const others = prev.filter((d) => d.day_number !== selectedDay);
                          return [...others, optimistic].sort(
                            (a, b) => a.day_number - b.day_number
                          );
                        });
                      }}
                      onBlur={(e) =>
                        saveCategoryNote(
                          selectedDay,
                          noteKey,
                          noteField,
                          e.target.value
                        )
                      }
                      placeholder="Izoh qo'shing..."
                      disabled={!editable || isSaving || !!isNoteSaving}
                      readOnly={!editable}
                      className="mt-2 w-full text-sm text-slate-600 placeholder-slate-300 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-300 focus:ring-1 focus:ring-emerald-300 disabled:opacity-50"
                    />
                  </div>
                  <button
                    onClick={() => toggleCategory(selectedDay, key, field)}
                    disabled={!editable || isSaving}
                    aria-label={`${label} — ${done ? "bajarildi" : "bajarilmadi"}`}
                    className={`w-11 h-11 shrink-0 rounded-md border-2 flex items-center justify-center transition-all disabled:opacity-50 ${
                      done
                        ? "bg-emerald-500 border-emerald-500"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    {done && (
                      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
                        <path
                          d="M5 13l4 4L19 7"
                          stroke="white"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {idx < CATEGORIES.length - 1 && (
                  <div className="border-b border-slate-100" />
                )}
              </div>
            );
          })}

          {allDone && (
            <p className="text-sm text-slate-500 italic text-center mt-6 px-4">
              {motivationFor(selectedDay)}
            </p>
          )}

          {error && (
            <p className="text-xs text-red-500 text-center mt-4">{error}</p>
          )}
        </div>

        <div className="px-5 pb-10 pt-4">
          <button
            onClick={handleReward}
            disabled={!allDone}
            className={`w-full max-w-xs mx-auto block rounded-full py-3.5 text-sm font-medium text-white transition-all ${
              allDone
                ? "bg-slate-800 hover:bg-slate-900 shadow-md"
                : "bg-slate-300 cursor-not-allowed"
            }`}
          >
            Kun mukofoti
          </button>
        </div>
      </div>
    );
  }

  // Bosh sahifa — gorizontal kunlar: 1-kundan boshlab bugungi + 3 kungacha
  const focusDay = currentDay;
  const visibleEnd = Math.min(40, focusDay + 3);
  const visibleDays = Array.from({ length: visibleEnd }, (_, i) => i + 1);
  const calendarDay = getCalendarChallengeDay(startedAt);
  const nextDay = currentDay + 1;
  const nextUnlockDate = getDayUnlockDate(challenge.started_at, nextDay);
  const showNextDayHint =
    nextDay <= 40 &&
    calendarDay === currentDay &&
    isDayComplete(dMap[currentDay]) &&
    !checkUnlocked(nextDay);
  const nextDayHint = showNextDayHint
    ? isUnlockTomorrow(nextUnlockDate)
      ? `${nextDay}-kun ertaga ochiladi`
      : `${nextDay}-kun ${formatUnlockDate(nextUnlockDate)} da ochiladi`
    : null;
  const blockedByPrevious =
    calendarDay === currentDay &&
    currentDay > 1 &&
    !checkUnlocked(currentDay) &&
    !isDayComplete(dMap[currentDay - 1]);

  return (
    <div className="min-h-screen island-gradient flex flex-col relative">
      <Confetti active={showConfetti} />

      {/* Header */}
      <header className="px-5 pt-5 flex items-center justify-between relative z-10">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-2 -ml-2 text-slate-800"
          aria-label="Menyu"
        >
          <Menu size={22} />
        </button>
        <p className="text-xs text-slate-600 font-medium text-right">
          {completedDays}/40 kun
          {syncLabel && (
            <span className="block text-[10px] text-slate-500 font-normal mt-0.5">
              {syncLabel}
            </span>
          )}
        </p>
      </header>

      {menuOpen && (
        <div className="absolute top-14 left-5 z-20 bg-white rounded-xl shadow-lg border border-slate-100 py-2 min-w-[140px]">
          <LogoutButton className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" />
        </div>
      )}

      {/* Orol */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-4">
        <FloatingIsland />
        <p className="text-center text-sm text-slate-600 mt-6 max-w-[240px] leading-relaxed">
          Har kuni uchala sohada ham nazarni tiy — oroling o&apos;sib bormoqda
        </p>
      </div>

      {error && (
        <p className="text-xs text-red-500 text-center px-5 mb-2">{error}</p>
      )}
      {syncUi === "offline" && !error && (
        <p className="text-xs text-amber-600 text-center px-5 mb-2">
          Oflayn rejim — o&apos;zgarishlar internet qaytganda saqlanadi
        </p>
      )}

      {/* Kun tugmalari — gorizontal, bugungi va oldingi kunlar bilan */}
      <div className="px-5 pb-10">
        <div
          ref={dayListRef}
          className={`flex flex-row items-center gap-4 overflow-x-auto p-2 scrollbar-hide w-full ${
            visibleDays.length <= 4 ? "justify-center" : "justify-start"
          }`}
        >
          {visibleDays.map((dayNumber) => {
            const unlocked = checkUnlocked(dayNumber);
            const viewable = checkViewable(dayNumber);
            const day = dMap[dayNumber];
            const complete = isDayComplete(day);
            const doneCount = dayProgressCount(day);
            const progress = doneCount / 3;
            const isFocus = dayNumber === focusDay;
            const label = `${dayNumber}-kun`;

            if (viewable) {
              const size = 72;
              const stroke = 5;
              const radius = (size - stroke) / 2;
              const circumference = 2 * Math.PI * radius;
              const dashOffset = circumference * (1 - progress);
              const trackColor = complete ? "#22C55E" : "rgba(148, 163, 184, 0.45)";
              const progressColor = complete ? "#22C55E" : "#22C55E";
              const fillColor = complete
                ? "bg-emerald-400"
                : doneCount > 0 || isFocus
                ? "bg-green-500"
                : "bg-amber-200";

              return (
                <button
                  key={dayNumber}
                  data-day={dayNumber}
                  onClick={() => openDay(dayNumber)}
                  aria-label={`${label}, ${doneCount}/3 bajarildi`}
                  className="relative shrink-0 w-[72px] h-[72px] flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                >
                  <svg
                    width={size}
                    height={size}
                    className="absolute inset-0 -rotate-90"
                    aria-hidden
                  >
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={trackColor}
                      strokeWidth={stroke}
                    />
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={progressColor}
                      strokeWidth={stroke}
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="transition-[stroke-dashoffset] duration-300 ease-out"
                    />
                  </svg>
                  <span
                    className={`relative z-10 w-[54px] h-[54px] rounded-full ${fillColor} flex items-center justify-center shadow-sm`}
                  >
                    <span className="text-[11px] font-bold text-white leading-tight text-center px-0.5">
                      {label}
                    </span>
                  </span>
                </button>
              );
            }

            return (
              <div
                key={dayNumber}
                data-day={dayNumber}
                aria-disabled
                className={`shrink-0 w-[72px] h-[72px] rounded-full border-[3px] flex items-center justify-center ${
                  isFocus
                    ? "border-slate-300 bg-slate-100"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <span
                  className={`text-xs font-semibold ${
                    isFocus ? "text-slate-400" : "text-slate-300"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {blockedByPrevious && (
          <p className="text-center text-xs text-amber-600 mt-4">
            {currentDay}-kun ochilishi uchun avval {currentDay - 1}-kuni
            tugallang
          </p>
        )}
        {nextDayHint && (
          <p className="text-center text-xs text-slate-500 mt-4">{nextDayHint}</p>
        )}
      </div>
    </div>
  );
}
