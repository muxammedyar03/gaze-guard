"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site-url";

export type AuthResult = {
  error: string | null;
  message?: string | null;
};

// Registers a new user with Supabase Auth (email + password).
export async function register(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!email || !password) {
    return { error: "Email va parolni kiriting." };
  }
  if (password.length < 6) {
    return { error: "Parol kamida 6 belgidan iborat bo'lishi kerak." };
  }
  if (password !== confirmPassword) {
    return { error: "Parollar mos kelmadi." };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
    },
  });

  if (error) {
    console.log(error);
    return { error: translateAuthError(error.message, error.code) };
  }

  // Email tasdiqlash yoqilgan bo'lsa, sessiya bo'lmaydi — xabar ko'rsatamiz.
  if (data.user && !data.session) {
    console.log(data);
    return {
      error: null,
      message: `Sizning emailingizga tasdiqlash xati yuborildi (${email}). Emailingizdagi havolani bosib hisobingizni faollashtiring, so'ng kirishingiz mumkin.`,
    };
  }

  redirect("/dashboard");
}

// Logs in an existing user.
export async function login(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Email va parolni kiriting." };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (
      error.code === "email_not_confirmed" ||
      error.message.includes("Email not confirmed")
    ) {
      return {
        error: null,
        message:
          "Emailingiz hali tasdiqlanmagan. Tasdiqlash xatidagi havolani bosing. Xat kelmadimi? Spam papkasini ham tekshiring.",
      };
    }
    return { error: translateAuthError(error.message, error.code) };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function translateAuthError(message: string, code?: string): string {
  const text = `${code ?? ""} ${message}`.toLowerCase();

  if (text.includes("over_email_send_rate_limit") || text.includes("email rate limit")) {
    return "Email yuborish limiti tugadi (Supabase). 1 soatdan keyin qayta urinib ko'ring, yoki Dashboard → Authentication → Providers → Email → \"Confirm email\" ni vaqtincha o'chiring.";
  }
  if (message.includes("Invalid login credentials")) {
    return "Email yoki parol noto'g'ri.";
  }
  if (message.includes("already registered") || message.includes("already exists")) {
    return "Bu email allaqachon ro'yxatdan o'tgan.";
  }
  if (message.includes("Password should be")) {
    return "Parol talablariga javob bermaydi (kamida 6 belgi).";
  }
  if (text.includes("redirect") && text.includes("not allowed")) {
    return "Redirect URL ruxsat etilmagan. Supabase Authentication → URL Configuration da production URL ni qo'shing.";
  }
  return "Xatolik yuz berdi. Qayta urinib ko'ring.";
}
