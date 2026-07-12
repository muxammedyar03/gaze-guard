import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Supabase email tasdiqlash havolasi shu route'ga keladi.
// Kodni sessiyaga almashtirib, foydalanuvchini dashboard'ga yo'naltiradi.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", "auth");
  return NextResponse.redirect(loginUrl);
}
