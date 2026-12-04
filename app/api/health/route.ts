import { NextResponse } from "next/server";
import { hasConfiguredGeminiKey } from "@/lib/gemini";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "krypton-redact",
      geminiConfigured: hasConfiguredGeminiKey(),
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
