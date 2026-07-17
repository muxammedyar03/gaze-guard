import { Capacitor } from "@capacitor/core";
import { Network } from "@capacitor/network";

export type NetworkListener = (online: boolean) => void;

export async function isOnline(): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const status = await Network.getStatus();
      return status.connected;
    } catch {
      return typeof navigator === "undefined" ? true : navigator.onLine;
    }
  }

  return typeof navigator === "undefined" ? true : navigator.onLine;
}

export function subscribeNetwork(listener: NetworkListener): () => void {
  let removed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  const onBrowser = () => {
    if (!removed) listener(navigator.onLine);
  };

  if (typeof window !== "undefined") {
    window.addEventListener("online", onBrowser);
    window.addEventListener("offline", onBrowser);
  }

  if (Capacitor.isNativePlatform()) {
    Network.addListener("networkStatusChange", (status) => {
      if (!removed) listener(status.connected);
    }).then((h) => {
      handle = h;
    });
  }

  return () => {
    removed = true;
    if (typeof window !== "undefined") {
      window.removeEventListener("online", onBrowser);
      window.removeEventListener("offline", onBrowser);
    }
    handle?.remove();
  };
}
