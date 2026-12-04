import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms and Conditions | Krypton-Redact",
  description:
    "Terms of use and mandatory human-in-the-loop review responsibility for Krypton-Redact.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-wider text-[#4B4E54] underline underline-offset-4 hover:text-[#121316]"
      >
        Back to Workstation
      </Link>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#121316]">
        Terms and Conditions
      </h1>
      <p className="mt-2 font-mono text-xs text-[#4B4E54]">
        Effective: December 2026 | Human-in-the-Loop Verification
      </p>

      <div className="mt-8 space-y-6 border-t border-[#D6D3CD] pt-8 text-sm leading-relaxed text-[#121316]">
        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            1. Human Review Responsibility
          </h2>
          <p className="text-[#4B4E54]">
            Automated regex and contextual AI detection assist with identifying
            sensitive fields, but no automated detector is infallible. You are
            responsible for inspecting the side-by-side comparison and confirming
            that all sensitive information is masked before downloading or
            distributing any document.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            2. Irreversible Rasterization
          </h2>
          <p className="text-[#4B4E54]">
            Sanitized PDFs are rebuilt from rasterized page images with all
            metadata, annotations, and embedded files stripped. Keep a secure
            backup of your original document if you need editable text later.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            3. Acceptable Local Usage
          </h2>
          <p className="text-[#4B4E54]">
            Only upload documents up to 15 MB that you are authorized to inspect
            and sanitize. Automated abuse or excessive concurrent requests are
            throttled by the local rate limiter.
          </p>
        </section>
      </div>
    </main>
  );
}
