# Ko'zni tiyish — 40 kunlik tracker

Next.js 14 (App Router) + Supabase Auth (JWT, cookie-based session) + Postgres (RLS bilan himoyalangan).

## Nima tayyor

- **Auth**: `/register`, `/login`, logout — barchasi Supabase Auth orqali (`@supabase/ssr`). JWT access/refresh token'lar httpOnly cookie'da saqlanadi, middleware har so'rovda avtomatik yangilaydi.
- **Himoyalangan sahifalar**: `/dashboard` faqat login qilgan foydalanuvchiga ochiq — middleware.ts orqali server-side tekshiriladi.
- **Supabase project**: `gaze-guard` (ID: `daakhjqawuyrrluiksjy`, region: `eu-central-1`) allaqachon yaratilgan va sxema qo'llanilgan.
- **Jadval sxemasi**: `challenges` (har bir 40-kunlik urinish) + `challenge_days` (har kun uchun 3 ta checkbox + izoh), ikkalasida ham Row Level Security yoqilgan — har bir user faqat o'z ma'lumotini ko'radi/o'zgartiradi.
- **UI**: sizning ikkinchi rasmingizdagi checklist uslubiga yaqin — toza kartalar, oltin rang urg'usi, har kun uchun 3 ta toggle (Telefon / Real hayot / Televizor) + izoh modal.

## O'rnatish

```bash
cd gaze-guard
npm install
cp .env.local.example .env.local   # kalitlar allaqachon to'ldirilgan
npm run dev
```

`.env.local` da quyidagilar bo'lishi kerak (allaqachon to'ldirilgan):

```
NEXT_PUBLIC_SUPABASE_URL=https://daakhjqawuyrrluiksjy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

`http://localhost:3000` da ochiladi.

## Supabase Auth sozlamalari (bir martalik)

Supabase dashboard > Authentication > URL Configuration bo'limida:

**Local:**
- **Site URL**: `http://localhost:3000`
- **Redirect URLs**: `http://localhost:3000/auth/callback`

**Production ([gaze-guard.vercel.app](https://gaze-guard.vercel.app/)) — majburiy:**
- **Site URL**: `https://gaze-guard.vercel.app`
- **Redirect URLs** (ikkalasini ham qo'shing):
  - `https://gaze-guard.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback` (local test uchun)

Vercel > Project > Settings > Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` = `https://gaze-guard.vercel.app` (Production)

Agar Site URL/Redirect URLs localhost qolsa, confirm email havolasi `localhost:3000` ga ketadi.

Email tasdiqlash (confirmation) sukut bo'yicha yoqilgan. Free plan'da soatiga juda kam tasdiqlash xati yuboriladi — `email rate limit exceeded` chiqsa:
- 1 soat kut ing, yoki
- Authentication > Providers > Email > **Confirm email** ni vaqtincha o'chiring (test uchun), yoki
- Custom SMTP ulang.

Eslatma: register/login **Server Action** orqali ishlaydi — brauzer Network tabida `supabase.co` so'rovi ko'rinmaydi (serverdan ketadi).

## Papka tuzilishi

```
app/
  page.tsx                 — bosh sahifa (auth holatiga qarab yo'naltiradi)
  login/page.tsx
  register/page.tsx
  dashboard/page.tsx        — himoyalangan, tracker shu yerda
  auth/actions.ts           — register/login/logout server actions
  api/challenge/route.ts        — active challenge olish/reset qilish
  api/challenge/day/route.ts    — bitta kunni saqlash (checkbox/izoh)
components/
  ChallengeTracker.tsx       — asosiy UI komponenti (client)
lib/supabase/
  client.ts                 — browser Supabase client
  server.ts                 — server Supabase client (cookie orqali)
middleware.ts                — session yangilash + route himoyasi
```

## Capacitor (Android / iOS)

App production saytni WebView da ochadi (`https://gaze-guard.vercel.app`) va challenge ma'lumotini IndexedDB da oflayn saqlaydi. Internet qaytganda `/api/challenge*` ga sync qilinadi.

```bash
npm install
npx cap sync
# Android (CLI):
cd android && ./gradlew assembleDebug
# yoki Android Studio:
npm run cap:android
# iOS (macOS + Xcode):
npm run cap:ios
```

Local debug uchun:

```bash
CAPACITOR_SERVER_URL=http://10.0.2.2:3000 CAPACITOR_CLEARTEXT=true npx cap sync android
```

Oflayn: birinchi marta online login + dashboard ochilishi kerak (cache yoziladi). Keyin airplane mode da toggle/izoh ishlaydi; online bo‘lganda outbox flush qilinadi.

Logout IndexedDB + outbox ni tozalaydi.

- Agar bir nechta odam bir xil challenge'ni ko'rishi kerak bo'lsa (masalan oila), `challenges` jadvaliga `shared_with` kabi maydon qo'shish mumkin — hozircha har bir user faqat o'zinikini ko'radi.
