"use client";

import { useCallback, useEffect, useState } from "react";

export interface LocalAnalyticsState {
  documentsProcessed: number;
  pagesRasterized: number;
  findingsMasked: number;
}

const STORAGE_KEY = "krypton_redact_local_stats_v1";

const DEFAULT_STATS: LocalAnalyticsState = {
  documentsProcessed: 0,
  pagesRasterized: 0,
  findingsMasked: 0,
};

/**
 * Self-contained privacy-respecting local analytics hook.
 * Stores anonymous counters in localStorage with zero external network calls.
 */
export function useLocalAnalytics() {
  const [stats, setStats] = useState<LocalAnalyticsState>(DEFAULT_STATS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalAnalyticsState>;
        setStats({
          documentsProcessed: Number(parsed.documentsProcessed) || 0,
          pagesRasterized: Number(parsed.pagesRasterized) || 0,
          findingsMasked: Number(parsed.findingsMasked) || 0,
        });
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const recordRedaction = useCallback(
    (pages: number, findingsCount: number) => {
      setStats((prev) => {
        const next: LocalAnalyticsState = {
          documentsProcessed: prev.documentsProcessed + 1,
          pagesRasterized: prev.pagesRasterized + Math.max(0, pages),
          findingsMasked: prev.findingsMasked + Math.max(0, findingsCount),
        };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
        return next;
      });
    },
    []
  );

  return { stats, recordRedaction };
}
