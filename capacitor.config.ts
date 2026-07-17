import type { CapacitorConfig } from "@capacitor/cli";

const PRODUCTION_URL = "https://gaze-guard.vercel.app";

const config: CapacitorConfig = {
  appId: "app.gazeguard",
  appName: "Gaze Guard",
  webDir: "www",
  server: {
    // Hosted Next.js app — API, auth, and SSR stay on Vercel.
    url: process.env.CAPACITOR_SERVER_URL || PRODUCTION_URL,
    cleartext: process.env.CAPACITOR_CLEARTEXT === "true",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
