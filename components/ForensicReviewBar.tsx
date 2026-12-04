"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import type { RedactionResult } from "@/types/redaction";

interface ForensicReviewBarProps {
  result: RedactionResult;
  isReprocessing: boolean;
  excludedIds: string[];
  onToggleFinding: (id: string) => void;
  onRerunSanitization: () => void;
  onReset: () => void;
}

export function ForensicReviewBar({
  result,
  isReprocessing,
  excludedIds,
  onToggleFinding,
  onRerunSanitization,
  onReset,
}: ForensicReviewBarProps) {
  const [humanReviewed, setHumanReviewed] = useState(false);

  const { forensicReport, findings, originalFileName, processingMs } = result;
  const canDownload = humanReviewed && forensicReport.passed && !isReprocessing;

  const handleDownload = () => {
    if (!canDownload) return;
    const binary = atob(result.redactedPdfBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeBase = originalFileName.replace(/\.pdf$/i, "");
    link.href = url;
    link.download = `${safeBase}-redacted.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Forensic Sanity Gate Banner */}
      <div
        className={`rounded-[4px] border p-4 ${
          forensicReport.passed
            ? "border-[#0F766E] bg-[#F0FDFA]"
            : "border-[#B91C1C] bg-[#FEF2F2]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                forensicReport.passed ? "bg-[#0F766E]" : "bg-[#B91C1C]"
              }`}
            />
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#121316]">
                {forensicReport.passed
                  ? "Forensic Sanity Gate: PASSED"
                  : "Forensic Sanity Gate: ATTENTION REQUIRED"}
              </p>
              <p className="mt-1 font-mono text-xs text-[#4B4E54]">
                {forensicReport.survivingPiiBytes} Surviving PII Bytes |{" "}
                {forensicReport.metadataFieldsStripped} Metadata Stripped (
                {forensicReport.metadataFieldsRemaining} Remaining) |{" "}
                {forensicReport.rasterizedPages} Rasterized Pages |{" "}
                {forensicReport.xrefRebuilt ? "Xref Rebuilt" : "Xref Pending"}
              </p>
            </div>
          </div>

          <span className="font-mono text-xs text-[#4B4E54]">
            {originalFileName} ({processingMs} ms)
          </span>
        </div>
      </div>

      {/* Findings List (Toggleable) */}
      <div className="rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6D3CD] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#121316]">
              Detected Sensitive Spans ({findings.length})
            </h3>
            <p className="text-xs text-[#4B4E54]">
              Only semantic tokens and salted HMAC-SHA256 digests are shown. Raw
              PII is never logged.
            </p>
          </div>
          {excludedIds.length > 0 && (
            <button
              type="button"
              disabled={isReprocessing}
              onClick={onRerunSanitization}
              className="rounded-[4px] border border-[#121316] bg-[#121316] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#26282E] active:translate-y-[1px] disabled:bg-[#9E9990]"
            >
              {isReprocessing ? "Re-running..." : "Re-run Sanitization"}
            </button>
          )}
        </div>

        {findings.length === 0 ? (
          <p className="py-4 text-xs text-[#4B4E54]">
            No PII patterns were detected in extractable text. All pages were
            still rasterized and metadata was stripped.
          </p>
        ) : (
          <div className="mt-3 max-h-48 overflow-y-auto divide-y divide-[#D6D3CD]">
            {findings.map((finding) => {
              const isApproved = !excludedIds.includes(finding.id);
              return (
                <label
                  key={finding.id}
                  className="flex cursor-pointer items-center justify-between gap-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={isApproved}
                      onCheckedChange={() => onToggleFinding(finding.id)}
                    />
                    <span className="font-mono font-medium text-[#121316]">
                      {finding.replacementToken || finding.category}
                    </span>
                    <span className="text-[#4B4E54]">{finding.label}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-[#4B4E54]">
                    <span>p.{finding.page}</span>
                    <span>
                      conf:{Math.round(finding.confidence * 100)}%
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Human-in-the-Loop Sign-Off & Download Bar */}
      <div className="sticky bottom-4 z-30 flex flex-col gap-4 rounded-[4px] border border-[#121316] bg-[#FFFFFF] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[#121316]">
          <Checkbox
            id="human-review-confirm"
            checked={humanReviewed}
            onCheckedChange={(checked) => setHumanReviewed(checked === true)}
          />
          <span>
            I have reviewed the redacted PDF against the original
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="rounded-[4px] border border-[#D6D3CD] bg-[#F8F7F4] px-4 py-2.5 text-sm font-medium text-[#121316] transition-colors hover:border-[#9E9990] hover:bg-[#F1EFE9] active:translate-y-[1px]"
          >
            Upload Another PDF
          </button>

          <button
            type="button"
            disabled={!canDownload}
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#0F766E] bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0D655E] active:translate-y-[1px] disabled:cursor-not-allowed disabled:border-[#D6D3CD] disabled:bg-[#F1EFE9] disabled:text-[#4B4E54]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8 2.5V10.5M8 10.5L4.5 7M8 10.5L11.5 7"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
              />
              <path
                d="M2.5 12.5H13.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
              />
            </svg>
            Download Redacted PDF
          </button>
        </div>
      </div>
    </div>
  );
}
