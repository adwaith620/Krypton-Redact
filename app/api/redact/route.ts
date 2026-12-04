import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  validatePdfHeaderBytes,
  validatePdfMetadata,
} from "@/lib/pdfValidation";
import { zeroFillBuffer } from "@/lib/memoryHygiene";
import { getActiveRedactionStrategy } from "@/lib/redaction";

export const runtime = "nodejs";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

function parseIdArray(raw: FormDataEntryValue | null): string[] | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === "string");
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait before submitting another PDF.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBuffer: ArrayBuffer | null = null;
  let byteView: Uint8Array | null = null;

  try {
    const formData = await req.formData();

    // Honeypot bot protection check
    const honeypot = formData.get("company_website");
    if (typeof honeypot === "string" && honeypot.trim().length > 0) {
      return NextResponse.json(
        { error: "Invalid submission." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "No PDF file provided in form field 'file'." },
        { status: 400 }
      );
    }

    const metaCheck = validatePdfMetadata(
      fileEntry.name,
      fileEntry.type,
      fileEntry.size
    );
    if (!metaCheck.valid) {
      return NextResponse.json({ error: metaCheck.error }, { status: 400 });
    }

    rawBuffer = await fileEntry.arrayBuffer();
    byteView = new Uint8Array(rawBuffer);

    const headerCheck = validatePdfHeaderBytes(byteView);
    if (!headerCheck.valid) {
      return NextResponse.json({ error: headerCheck.error }, { status: 400 });
    }

    const approvedIds = parseIdArray(formData.get("approvedIds"));
    const excludedIds = parseIdArray(formData.get("excludedIds"));

    const strategy = getActiveRedactionStrategy();
    const result = await strategy.redactPdf(rawBuffer, {
      fileName: fileEntry.name,
      approvedIds,
      excludedIds,
    });

    if (!result.forensicReport.passed) {
      return NextResponse.json(
        {
          error:
            "Post-sanitization forensic gate failed. Output PDF was withheld.",
          forensicReport: result.forensicReport,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error:
          "Unable to process the uploaded PDF. Verify it is a valid, unencrypted PDF document.",
      },
      { status: 422 }
    );
  } finally {
    zeroFillBuffer(byteView);
    zeroFillBuffer(rawBuffer);
  }
}
