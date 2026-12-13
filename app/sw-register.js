'use client';

import { useEffect } from 'react';

// Registers the service worker so the dashboard can be installed
// on a phone home screen (Android install prompt / iOS Add to Home Screen).
export default function SwRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Installability is a nice-to-have; the dashboard works fine without it.
      });
    }
  }, []);
  return null;
}
