import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#D6D3CD] bg-[#FFFFFF]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 text-xs text-[#4B4E54] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono font-medium text-[#121316]">
            KRYPTON-REDACT
          </span>
          <span>Local-only forensic PDF sanitization workstation.</span>
        </div>

        <div className="flex items-center gap-6">
          <Link
            href="/privacy"
            className="underline-offset-4 transition-colors hover:text-[#121316] hover:underline"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="underline-offset-4 transition-colors hover:text-[#121316] hover:underline"
          >
            Terms and Conditions
          </Link>
        </div>
      </div>
    </footer>
  );
}
