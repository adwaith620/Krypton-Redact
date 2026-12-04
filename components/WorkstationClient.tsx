"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { PdfDropzone } from "@/components/PdfDropzone";
import { ForensicReviewBar } from "@/components/ForensicReviewBar";
import { BenchmarkPanel } from "@/components/BenchmarkPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocalAnalytics } from "@/lib/useLocalAnalytics";
import type { RedactionResult } from "@/types/redaction";

const PdfCompareViewer = dynamic(
  () =>
    import("@/components/PdfCompareViewer").then((mod) => mod.PdfCompareViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[50vh] items-center justify-center rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] font-mono text-xs text-[#4B4E54]">
        Initializing local PDF comparison canvas...
      </div>
    ),
  }
);

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function WorkstationClient() {
  const { stats, recordRedaction } = useLocalAnalytics();

  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [redactedBytes, setRedactedBytes] = useState<Uint8Array | null>(null);
  const [result, setResult] = useState<RedactionResult | null>(null);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [honeypotValue, setHoneypotValue] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runRedactionRequest = useCallback(
    async (file: File, excluded: string[], honeypot: string) => {
      setIsProcessing(true);
      setErrorMessage(null);

      try {
        const origBuffer = await file.arrayBuffer();
        const origUint8 = new Uint8Array(origBuffer);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("company_website", honeypot);
        if (excluded.length > 0) {
          formData.append("excludedIds", JSON.stringify(excluded));
        }

        const response = await fetch("/api/redact", {
          method: "POST",
          body: formData,
        });

        const payload = (await response.json()) as RedactionResult & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            payload.error || "Redaction pipeline returned an error."
          );
        }

        const redUint8 = decodeBase64ToBytes(payload.redactedPdfBase64);
        setActiveFile(file);
        setOriginalBytes(origUint8);
        setRedactedBytes(redUint8);
        setResult(payload);
        recordRedaction(payload.pageCount, payload.findings.length);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to process PDF document.";
        setErrorMessage(msg);
      } finally {
        setIsProcessing(false);
      }
    },
    [recordRedaction]
  );

  const handleFileSelected = (file: File, honeypot: string) => {
    setExcludedIds([]);
    setHoneypotValue(honeypot);
    void runRedactionRequest(file, [], honeypot);
  };

  const handleToggleFinding = (id: string) => {
    setExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRerun = () => {
    if (!activeFile) return;
    void runRedactionRequest(activeFile, excludedIds, honeypotValue);
  };

  const handleReset = () => {
    setActiveFile(null);
    setOriginalBytes(null);
    setRedactedBytes(null);
    setResult(null);
    setExcludedIds([]);
    setErrorMessage(null);
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
      <Tabs defaultValue="workstation" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6D3CD] pb-4">
          <TabsList>
            <TabsTrigger value="workstation">Workstation</TabsTrigger>
            <TabsTrigger value="benchmark">Benchmark (30 Docs)</TabsTrigger>
          </TabsList>
          <span className="font-mono text-xs text-[#4B4E54]">
            Local session: {stats.documentsProcessed} docs |{" "}
            {stats.pagesRasterized} pages | {stats.findingsMasked} spans
          </span>
        </div>

        <TabsContent value="workstation">
          {!result || !originalBytes || !redactedBytes ? (
            <div className="mx-auto max-w-3xl space-y-8 py-4 sm:py-6">
              <div className="space-y-3">
                <h1 className="text-3xl font-semibold tracking-tight text-[#121316] sm:text-4xl">
                  Forensic PDF Redaction and Metadata Destruction
                </h1>
                <p className="text-base leading-relaxed text-[#4B4E54]">
                  Upload a PDF to inspect and mask sensitive fields before
                  sharing. Every page is rasterized at 200 DPI, stripped of
                  hidden metadata, and verified byte-by-byte prior to human
                  sign-off.
                </p>
              </div>

              <PdfDropzone
                isProcessing={isProcessing}
                errorMessage={errorMessage}
                onFileSelected={handleFileSelected}
              />

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D6D3CD] pt-6 font-mono text-xs text-[#4B4E54]">
                <span>Ephemeral RAM only | 0 disk writes</span>
                <span>200 DPI Pixel Destruction | Xref Rebuilt</span>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-[#121316]">
                    Side-by-Side Forensic Review
                  </h1>
                  <p className="mt-1 text-sm text-[#4B4E54]">
                    Verify every masked region in the sanitized raster against
                    the original document before downloading.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#4B4E54]">
                  {result.pageCount}{" "}
                  {result.pageCount === 1 ? "page" : "pages"} |{" "}
                  {result.findings.length} findings
                </span>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-[4px] border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
                >
                  {errorMessage}
                </div>
              )}

              <PdfCompareViewer
                originalPdfBytes={originalBytes}
                redactedPdfBytes={redactedBytes}
                pageCount={result.pageCount}
              />

              <ForensicReviewBar
                result={result}
                isReprocessing={isProcessing}
                excludedIds={excludedIds}
                onToggleFinding={handleToggleFinding}
                onRerunSanitization={handleRerun}
                onReset={handleReset}
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="benchmark">
          <BenchmarkPanel />
        </TabsContent>
      </Tabs>
    </main>
  );
}
