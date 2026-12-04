"use client";

import benchmarkData from "@/data/benchmark_results.json";

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function BenchmarkPanel() {
  const { regexBaseline, kryptonHybrid, documents, documentCount, hybridEngineMode } =
    benchmarkData;

  return (
    <section
      aria-label="30-Document PII Detection Benchmark"
      className="space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#121316]">
            {documentCount}-Document Regex Baseline vs. Krypton Hybrid Benchmark
          </h2>
          <p className="mt-1 text-sm text-[#4B4E54]">
            Evaluated across HR, Medical, Legal, and Customer Support documents
            containing both structured PII and contextual quasi-identifiers.
          </p>
        </div>
        <span className="rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs text-[#4B4E54]">
          Mode: {hybridEngineMode}
        </span>
      </div>

      {/* Side-by-Side Precision / Recall / F1 Scorecard */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF] p-6">
          <div className="flex items-center justify-between border-b border-[#D6D3CD] pb-3">
            <h3 className="text-sm font-semibold text-[#121316]">
              Regex-Only Baseline
            </h3>
            <span className="font-mono text-xs text-[#4B4E54]">
              Stage 1 Only
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">Precision</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#121316]">
                {pct(regexBaseline.precision)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">Recall</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#B91C1C]">
                {pct(regexBaseline.recall)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">F1 Score</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#121316]">
                {pct(regexBaseline.f1)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 font-mono text-xs text-[#4B4E54]">
            TP: {regexBaseline.tp} | FP: {regexBaseline.fp} | FN:{" "}
            {regexBaseline.fn}
          </p>
        </div>

        <div className="rounded-[4px] border border-[#121316] bg-[#FFFFFF] p-6">
          <div className="flex items-center justify-between border-b border-[#D6D3CD] pb-3">
            <h3 className="text-sm font-semibold text-[#121316]">
              Krypton-Redact Hybrid
            </h3>
            <span className="font-mono text-xs font-medium text-[#0F766E]">
              Regex + Contextual AI
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">Precision</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#121316]">
                {pct(kryptonHybrid.precision)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">Recall</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F766E]">
                {pct(kryptonHybrid.recall)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-[#4B4E54]">F1 Score</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#0F766E]">
                {pct(kryptonHybrid.f1)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 font-mono text-xs text-[#4B4E54]">
            TP: {kryptonHybrid.tp} | FP: {kryptonHybrid.fp} | FN:{" "}
            {kryptonHybrid.fn}
          </p>
        </div>
      </div>

      {/* Per-Document Breakdown */}
      <div className="overflow-x-auto rounded-[4px] border border-[#D6D3CD] bg-[#FFFFFF]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#D6D3CD] bg-[#F8F7F4] font-mono text-[#4B4E54]">
              <th className="px-4 py-3 font-medium">Doc ID</th>
              <th className="px-4 py-3 font-medium">Domain</th>
              <th className="px-4 py-3 font-medium">Document Title</th>
              <th className="px-4 py-3 font-medium">GT Spans</th>
              <th className="px-4 py-3 font-medium">Regex F1</th>
              <th className="px-4 py-3 font-medium">Hybrid F1</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D6D3CD]">
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-[#F8F7F4]">
                <td className="px-4 py-2.5 font-mono text-[#121316]">
                  {doc.id}
                </td>
                <td className="px-4 py-2.5 text-[#4B4E54]">{doc.domain}</td>
                <td className="px-4 py-2.5 font-medium text-[#121316]">
                  {doc.title}
                </td>
                <td className="px-4 py-2.5 font-mono text-[#4B4E54]">
                  {doc.groundTruthCount}
                </td>
                <td className="px-4 py-2.5 font-mono text-[#4B4E54]">
                  {pct(doc.regex.f1)}
                </td>
                <td className="px-4 py-2.5 font-mono font-medium text-[#0F766E]">
                  {pct(doc.hybrid.f1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
