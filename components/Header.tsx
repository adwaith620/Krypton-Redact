import Link from "next/link";

export function Header() {
  return (
    <header className="border-b border-[#D6D3CD] bg-[#FFFFFF]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 text-[#121316] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#121316]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 32 32"
            fill="none"
            role="img"
            aria-label="Krypton-Redact mark"
          >
            <rect width="32" height="32" rx="4" fill="#121316" />
            <rect
              x="7"
              y="6"
              width="18"
              height="20"
              rx="1.5"
              stroke="#F8F7F4"
              strokeWidth="1.5"
            />
            <rect x="10" y="11" width="12" height="3" fill="#B91C1C" />
            <line
              x1="10"
              y1="18"
              x2="22"
              y2="18"
              stroke="#F8F7F4"
              strokeWidth="1.5"
            />
            <line
              x1="10"
              y1="22"
              x2="18"
              y2="22"
              stroke="#F8F7F4"
              strokeWidth="1.5"
            />
          </svg>
          <span className="text-base font-semibold tracking-tight">
            Krypton-Redact
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 text-sm font-medium text-[#4B4E54]"
        >
          <Link
            href="/privacy"
            className="transition-colors hover:text-[#121316]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="transition-colors hover:text-[#121316]"
          >
            Terms
          </Link>
        </nav>
      </div>
    </header>
  );
}
