import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET: returns the user's active challenge (creating one if none exists),
// along with all 40 day rows.
export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let { data: challenge } = await supabase
    .from("challenges")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!challenge) {
    const { data: created, error: createError } = await supabase
      .from("challenges")
      .insert({ user_id: user.id })
      .select("*")
      .single();

    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 500 });
    }
    challenge = created;
  }

  const { data: days, error: daysError } = await supabase
    .from("challenge_days")
    .select("*")
    .eq("challenge_id", challenge.id)
    .order("day_number", { ascending: true });

  if (daysError) {
    return NextResponse.json({ error: daysError.message }, { status: 500 });
  }

  return NextResponse.json({ challenge, days });
}

// POST: resets the current challenge (marks it finished) and starts a fresh one.
export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await supabase
    .from("challenges")
    .update({ is_active: false, finished_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("is_active", true);

  const { data: created, error } = await supabase
    .from("challenges")
    .insert({ user_id: user.id })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ challenge: created, days: [] });
}
