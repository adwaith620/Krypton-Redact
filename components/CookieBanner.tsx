"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "krypton_redact_cookie_consent_v1";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CONSENT_KEY);
      if (!stored) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleDismiss = (choice: "essential" | "acknowledged") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Ignore storage failures
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Local storage and cookie notice"
      className="fixed bottom-4 right-4 z-50 max-w-md rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] p-4 shadow-md"
    >
      <p className="text-xs leading-relaxed text-[#121316]">
        Krypton-Redact uses local browser storage only for essential preferences
        and anonymous session counters. No third-party tracking cookies are
        used.{" "}
        <Link
          href="/privacy"
          className="font-medium underline underline-offset-4 hover:text-[#0F766E]"
        >
          Read Privacy Policy
        </Link>
        .
      </p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => handleDismiss("essential")}
          className="rounded-[4px] border border-[#D6D3CD] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#121316] transition-colors hover:border-[#9E9990] hover:bg-[#F1EFE9] active:translate-y-[1px]"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => handleDismiss("acknowledged")}
          className="rounded-[4px] border border-[#121316] bg-[#121316] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#26282E] active:translate-y-[1px]"
        >
          Acknowledge
        </button>
      </div>
    </aside>
  );
}
