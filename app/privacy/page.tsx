import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Krypton-Redact",
  description:
    "Ephemeral RAM processing, zero-fill memory hygiene, and local-only storage policy for Krypton-Redact.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-wider text-[#4B4E54] underline underline-offset-4 hover:text-[#121316]"
      >
        Back to Workstation
      </Link>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-[#121316]">
        Privacy Policy
      </h1>
      <p className="mt-2 font-mono text-xs text-[#4B4E54]">
        Effective: December 2026 | Local Workstation Architecture
      </p>

      <div className="mt-8 space-y-6 border-t border-[#D6D3CD] pt-8 text-sm leading-relaxed text-[#121316]">
        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            1. Ephemeral In-Memory PDF Processing
          </h2>
          <p className="text-[#4B4E54]">
            Uploaded PDF documents are processed strictly in volatile server RAM
            on your local Node.js instance. Krypton-Redact never writes
            unredacted PDFs, extracted text chunks, or sanitized outputs to
            server disk or third-party cloud storage.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            2. Memory Zero-Fill and Audit Logs
          </h2>
          <p className="text-[#4B4E54]">
            Immediately after generating the sanitized PDF and running the
            Post-Sanitization Forensic Sanity Gate, temporary buffers are
            explicitly overwritten with zeros. Audit manifests record only
            salted HMAC-SHA256 digests, page numbers, and semantic token labels,
            never raw personal information.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            3. Optional Gemini Contextual Detection
          </h2>
          <p className="text-[#4B4E54]">
            When a server-side{" "}
            <code className="rounded-[4px] bg-[#F1EFE9] px-1.5 py-0.5 font-mono text-xs text-[#121316]">
              GEMINI_API_KEY
            </code>{" "}
            is configured in{" "}
            <code className="rounded-[4px] bg-[#F1EFE9] px-1.5 py-0.5 font-mono text-xs text-[#121316]">
              .env.local
            </code>
            , extracted page text is sent from the local server to the Gemini
            API solely to identify personal names, addresses, and contextual
            quasi-identifiers. Your API key is never exposed to the browser.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold">
            4. Local Storage and Telemetry
          </h2>
          <p className="text-[#4B4E54]">
            Krypton-Redact uses browser{" "}
            <code className="rounded-[4px] bg-[#F1EFE9] px-1.5 py-0.5 font-mono text-xs text-[#121316]">
              localStorage
            </code>{" "}
            only to remember your cookie consent preference and anonymous local
            session counters (documents processed, pages rasterized). Zero
            external analytics or tracking scripts are loaded.
          </p>
        </section>
      </div>
    </main>
  );
}
