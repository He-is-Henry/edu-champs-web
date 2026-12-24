"use client";

import { useEffect } from "react";

/** Registers the service worker (push + offline page). Renders nothing. */
export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Private windows and some browsers refuse: the site still works, just without push
    });
  }, []);
  return null;
}
