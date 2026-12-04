"use client";

import { useRef, useState } from "react";
import {
  validatePdfHeaderBytes,
  validatePdfMetadata,
} from "@/lib/pdfValidation";

interface PdfDropzoneProps {
  isProcessing: boolean;
  errorMessage: string | null;
  onFileSelected: (file: File, honeypotValue: string) => void;
}

const SAMPLE_DOCUMENTS = [
  {
    fileName: "hr-offer-packet.pdf",
    label: "HR Offer Packet",
    meta: "Email, SSN, Address, Metadata",
  },
  {
    fileName: "medical-intake-note.pdf",
    label: "Medical Intake Note",
    meta: "MRN, DOB, Physician, IP",
  },
  {
    fileName: "legal-incident-memo.pdf",
    label: "Legal Incident Memo",
    meta: "Witness, Docket, SSN, IP",
  },
] as const;

export function PdfDropzone({
  isProcessing,
  errorMessage,
  onFileSelected,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");

  const validateAndSubmit = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);

    const metaCheck = validatePdfMetadata(file.name, file.type, file.size);
    if (!metaCheck.valid) {
      setLocalError(metaCheck.error ?? "Invalid PDF file.");
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 8).arrayBuffer();
      const headerCheck = validatePdfHeaderBytes(new Uint8Array(headerBuffer));
      if (!headerCheck.valid) {
        setLocalError(headerCheck.error ?? "Invalid PDF file signature.");
        return;
      }
    } catch {
      setLocalError("Unable to read the selected PDF file.");
      return;
    }

    onFileSelected(file, honeypot);
  };

  const activeError = localError || errorMessage;

  const handleLoadSample = async (fileName: string) => {
    if (isProcessing) return;
    setLocalError(null);
    try {
      const res = await fetch(`/samples/${fileName}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch sample ${fileName}`);
      }
      const blob = await res.blob();
      const sampleFile = new File([blob], fileName, {
        type: "application/pdf",
      });
      await validateAndSubmit(sampleFile);
    } catch {
      setLocalError(`Unable to load sample document ${fileName}.`);
    }
  };

  return (
    <div className="rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] p-6 sm:p-8">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isProcessing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (isProcessing) return;
          const file = e.dataTransfer.files?.[0];
          void validateAndSubmit(file);
        }}
        className={`flex flex-col items-center justify-center rounded-[4px] border border-dashed px-6 py-12 text-center transition-colors ${
          isDragging
            ? "border-[#121316] bg-[#F1EFE9]"
            : "border-[#9E9990] bg-[#F8F7F4]"
        }`}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#121316]"
        >
          <path
            d="M12 15V4M12 4L7.5 8.5M12 4L16.5 8.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
          <path
            d="M4 16V19C4 19.5523 4.44772 20 5 20H19C19.5523 20 20 19.5523 20 19V16"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>

        <h2 className="mt-4 text-base font-semibold text-[#121316]">
          Select a PDF document to inspect and redact
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#4B4E54]">
          Maximum file size 15 MB. Processed strictly in server RAM with
          pixel-level rasterization and full metadata stripping.
        </p>

        {/* Honeypot input for automated bot filtering */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="company_website">Company Website</label>
          <input
            id="company_website"
            name="company_website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="sr-only"
          aria-label="Choose PDF file to redact"
          onChange={(e) => {
            const file = e.target.files?.[0];
            void validateAndSubmit(file);
            e.target.value = "";
          }}
        />

        <button
          type="button"
          disabled={isProcessing}
          onClick={() => inputRef.current?.click()}
          className="mt-6 inline-flex items-center gap-2 rounded-[4px] border border-[#121316] bg-[#121316] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#26282E] active:translate-y-[1px] disabled:cursor-not-allowed disabled:border-[#9E9990] disabled:bg-[#9E9990]"
        >
          {isProcessing ? "Running Forensic Pipeline..." : "Upload PDF to Redact"}
        </button>
      </div>

      {activeError && (
        <div
          role="alert"
          className="mt-4 rounded-[4px] border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
        >
          {activeError}
        </div>
      )}

      {/* One-Click Sample PDF Loaders */}
      <div className="mt-6 border-t border-[#D6D3CD] pt-5">
        <p className="font-mono text-xs uppercase tracking-wider text-[#4B4E54]">
          Or test immediately with a synthetic sample PDF
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {SAMPLE_DOCUMENTS.map((sample) => (
            <button
              key={sample.fileName}
              type="button"
              disabled={isProcessing}
              onClick={() => void handleLoadSample(sample.fileName)}
              className="flex flex-col items-start rounded-[4px] border border-[#D6D3CD] bg-[#F8F7F4] px-3.5 py-2.5 text-left transition-colors hover:border-[#121316] hover:bg-[#F1EFE9] active:translate-y-[1px] disabled:cursor-not-allowed disabled:text-[#9E9990]"
            >
              <span className="text-xs font-semibold text-[#121316]">
                {sample.label}
              </span>
              <span className="mt-0.5 font-mono text-[11px] text-[#4B4E54]">
                {sample.meta}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
