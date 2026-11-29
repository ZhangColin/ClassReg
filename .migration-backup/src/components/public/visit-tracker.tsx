"use client";

import { useEffect } from "react";

type VisitTrackerProps = {
  path: string;
  classId?: string;
  source?: string;
};

export function VisitTracker({ path, classId, source }: VisitTrackerProps) {
  useEffect(() => {
    const payload = JSON.stringify({ path, classId, source });
    const blob = new Blob([payload], { type: "application/json" });

    if (navigator.sendBeacon?.("/api/analytics/visit", blob)) return;

    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => null);
  }, [classId, path, source]);

  return null;
}
