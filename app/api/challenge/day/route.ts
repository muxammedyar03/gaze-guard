import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  parseDayNotes,
  serializeDayNotes,
  setCategoryNote,
  type DayNotes,
} from "@/lib/day-notes";
import { isDayUnlocked } from "@/lib/challenge-days";

type DayPayload = {
  challengeId: string;
  dayNumber: number;
  phoneDone?: boolean;
  lifeDone?: boolean;
  tvDone?: boolean;
  phoneNote?: string;
  lifeNote?: string;
  tvNote?: string;
  note?: string;
};

async function loadExistingNotes(
  supabase: ReturnType<typeof createClient>,
  challengeId: string,
  dayNumber: number
): Promise<DayNotes> {
  const { data } = await supabase
    .from("challenge_days")
    .select("note")
    .eq("challenge_id", challengeId)
    .eq("day_number", dayNumber)
    .maybeSingle();

  return parseDayNotes(data?.note);
}

// POST: upserts a single day row (category toggles and/or notes) for the
// authenticated user's own challenge.
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as DayPayload;
  const { challengeId, dayNumber } = body;

  if (!challengeId || !dayNumber || dayNumber < 1 || dayNumber > 40) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { data: challenge } = await supabase
    .from("challenges")
    .select("id, started_at")
    .eq("id", challengeId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!challenge) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: existingDays } = await supabase
    .from("challenge_days")
    .select("day_number, phone_done, life_done, tv_done")
    .eq("challenge_id", challengeId);

  const dayMap: Record<
    number,
    { phone_done: boolean; life_done: boolean; tv_done: boolean }
  > = {};
  for (const d of existingDays || []) {
    dayMap[d.day_number] = d;
  }

  if (!isDayUnlocked(dayNumber, challenge.started_at, dayMap)) {
    return NextResponse.json({ error: "Bu kun hali ochilmagan" }, { status: 403 });
  }

  const updatePayload: Record<string, unknown> = {
    challenge_id: challengeId,
    day_number: dayNumber,
    updated_at: new Date().toISOString(),
  };

  if (typeof body.phoneDone === "boolean") updatePayload.phone_done = body.phoneDone;
  if (typeof body.lifeDone === "boolean") updatePayload.life_done = body.lifeDone;
  if (typeof body.tvDone === "boolean") updatePayload.tv_done = body.tvDone;

  const hasCategoryNotes =
    typeof body.phoneNote === "string" ||
    typeof body.lifeNote === "string" ||
    typeof body.tvNote === "string";

  if (hasCategoryNotes || typeof body.note === "string") {
    let notes = hasCategoryNotes
      ? await loadExistingNotes(supabase, challengeId, dayNumber)
      : {};

    if (typeof body.phoneNote === "string") {
      notes = setCategoryNote(notes, "phone", body.phoneNote);
    }
    if (typeof body.lifeNote === "string") {
      notes = setCategoryNote(notes, "life", body.lifeNote);
    }
    if (typeof body.tvNote === "string") {
      notes = setCategoryNote(notes, "tv", body.tvNote);
    }

    if (typeof body.note === "string" && !hasCategoryNotes) {
      updatePayload.note = body.note;
    } else {
      updatePayload.note = serializeDayNotes(notes);
    }
  }

  const { data, error } = await supabase
    .from("challenge_days")
    .upsert(updatePayload, { onConflict: "challenge_id,day_number" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ day: data });
}
