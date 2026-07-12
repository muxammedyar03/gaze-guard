export type DayNotes = {
  phone?: string;
  life?: string;
  tv?: string;
};

export function parseDayNotes(raw: string | null | undefined): DayNotes {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as DayNotes;
    if (parsed && typeof parsed === "object") return parsed;
  } catch {
    // Eski format: bitta umumiy izoh
    return { phone: raw };
  }
  return {};
}

export function serializeDayNotes(notes: DayNotes): string {
  return JSON.stringify(notes);
}

export function getCategoryNote(
  notes: DayNotes,
  category: "phone" | "life" | "tv"
): string {
  return notes[category]?.trim() ?? "";
}

export function setCategoryNote(
  notes: DayNotes,
  category: "phone" | "life" | "tv",
  value: string
): DayNotes {
  return { ...notes, [category]: value };
}
