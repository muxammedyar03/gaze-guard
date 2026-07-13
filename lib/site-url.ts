// Auth redirect URL'lari uchun sayt manzili.
// Production'da hech qachon localhost qaytarmasligi kerak — aks holda
// confirm email havolasi localhost:3000 ga ketadi.
const PRODUCTION_SITE_URL = "https://gaze-guard.vercel.app";

export function getSiteUrl() {
  const strip = (url: string) => url.replace(/\/$/, "");
  const isLocal = (url: string) => /localhost|127\.0\.0\.1/.test(url);
  const onVercel = Boolean(process.env.VERCEL);
  const isProd = process.env.NODE_ENV === "production" || onVercel;

  const explicit = process.env.NEXT_PUBLIC_SITE_URL
    ? strip(process.env.NEXT_PUBLIC_SITE_URL)
    : null;

  // Vercel/production'da localhost qiymatini e'tiborsiz qoldiramiz.
  if (explicit && !(isProd && isLocal(explicit))) {
    return explicit;
  }

  if (isProd) {
    const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (productionHost) {
      return `https://${strip(productionHost.replace(/^https?:\/\//, ""))}`;
    }
    if (process.env.VERCEL_URL) {
      return `https://${strip(process.env.VERCEL_URL.replace(/^https?:\/\//, ""))}`;
    }
    return PRODUCTION_SITE_URL;
  }

  return "http://localhost:3000";
}
