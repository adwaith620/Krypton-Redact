import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found | Krypton-Redact",
  description: "The requested document workstation route could not be located.",
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-start justify-center px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-[#B91C1C]">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#121316]">
        Document route not found
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[#4B4E54]">
        The requested page does not exist on this local Krypton-Redact
        workstation. Return to the primary PDF redaction workspace to inspect and
        sanitize documents.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center rounded-[4px] border border-[#121316] bg-[#121316] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#26282E] active:translate-y-[1px]"
      >
        Return to Workstation
      </Link>
    </main>
  );
}
