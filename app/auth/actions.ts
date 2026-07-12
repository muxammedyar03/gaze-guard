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
    return { error: translateAuthError(error.message) };
  }

  // Email tasdiqlash yoqilgan bo'lsa, sessiya bo'lmaydi — xabar ko'rsatamiz.
  if (data.user && !data.session) {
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
    return { error: translateAuthError(error.message) };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) {
    return "Email yoki parol noto'g'ri.";
  }
  if (message.includes("already registered") || message.includes("already exists")) {
    return "Bu email allaqachon ro'yxatdan o'tgan.";
  }
  if (message.includes("Password should be")) {
    return "Parol talablariga javob bermaydi (kamida 6 belgi).";
  }
  return "Xatolik yuz berdi. Qayta urinib ko'ring.";
}
