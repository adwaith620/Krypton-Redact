import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CookieBanner } from "@/components/CookieBanner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "Krypton-Redact | Forensic PDF Redaction Workstation",
  description:
    "Upload a PDF to inspect and mask sensitive fields with pixel-level destruction, metadata stripping, and human review sign-off.",
  openGraph: {
    title: "Krypton-Redact | Forensic PDF Redaction Workstation",
    description:
      "Inspect original and sanitized PDFs side by side with pixel-level destruction, metadata stripping, and human review sign-off.",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Krypton-Redact | Forensic PDF Redaction Workstation",
    description:
      "Forensic PDF redaction and metadata destruction workstation.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#121316]">
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
