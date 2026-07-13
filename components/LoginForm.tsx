"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { login, type AuthResult } from "@/app/auth/actions";

const initialState: AuthResult = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-slate-800 text-white font-medium text-sm rounded-full py-3 hover:bg-slate-900 transition-colors disabled:opacity-60"
    >
      {pending ? "Kirilmoqda..." : "Kirish"}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useFormState(login, initialState);
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const authError = errorParam === "auth";
  const otpExpired = errorParam === "otp_expired";

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-gradient-to-b from-cream to-sky">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h1 className="text-xl font-semibold text-slate-900 mb-1 text-center">
          Hisobingizga kiring
        </h1>
        <p className="text-sm text-slate-500 mb-6 text-center">
          Ko&apos;zni tiyish — 40 kunlik sinov
        </p>

        <form action={formAction} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1.5" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
              placeholder="siz@example.com"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1.5" htmlFor="password">
              Parol
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
              placeholder="••••••••"
            />
          </div>

          {otpExpired && !state.message && (
            <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2 leading-relaxed">
              Tasdiqlash havolasi muddati o&apos;tgan yoki allaqachon ishlatilgan.
              Yangi hisob yarating yoki Confirm email o&apos;chirilgan bo&apos;lsa to&apos;g&apos;ridan-to&apos;g&apos;ri kiring.
            </p>
          )}

          {authError && !state.message && (
            <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">
              Email tasdiqlash muvaffaqiyatsiz. Qayta urinib ko&apos;ring yoki qayta ro&apos;yxatdan o&apos;ting.
            </p>
          )}

          {state.error && (
            <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">
              {state.error}
            </p>
          )}

          {state.message && (
            <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 leading-relaxed">
              {state.message}
            </p>
          )}

          <SubmitButton />
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          Hisobingiz yo&apos;qmi?{" "}
          <Link href="/register" className="text-emerald-600 hover:text-emerald-700 font-medium">
            Ro&apos;yxatdan o&apos;ting
          </Link>
        </p>
      </div>
    </main>
  );
}
