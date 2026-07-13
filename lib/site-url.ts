// Auth redirect URL'lari uchun sayt manzili.
// Production'da hech qachon localhost qaytarmasligi kerak — aks holda
// confirm email havolasi localhost:3000 ga ketadi.
export function getSiteUrl() {
  const strip = (url: string) => url.replace(/\/$/, "");
  const isLocal = (url: string) => /localhost|127\.0\.0\.1/.test(url);
  const onVercel = Boolean(process.env.VERCEL);

  const explicit = process.env.NEXT_PUBLIC_SITE_URL
    ? strip(process.env.NEXT_PUBLIC_SITE_URL)
    : null;

  // Vercel'da localhost qiymati (masalan .env.example dan olingan) e'tiborsiz.
  if (explicit && !(onVercel && isLocal(explicit))) {
    return explicit;
  }

  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (productionHost) {
    return `https://${strip(productionHost.replace(/^https?:\/\//, ""))}`;
  }

  if (process.env.VERCEL_URL) {
    return `https://${strip(process.env.VERCEL_URL.replace(/^https?:\/\//, ""))}`;
  }

  return "http://localhost:3000";
}
