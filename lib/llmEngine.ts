import { Type } from "@google/genai";
import { GEMINI_EXTRACTION_MODEL, getGeminiClient } from "@/lib/gemini";
import type { DetectedSpan } from "@/lib/regexEngine";
import type { PiiCategory } from "@/types/redaction";

interface LlmPiiEntity {
  text: string;
  category: "PERSON" | "ADDRESS" | "QUASI_ID";
  confidence: number;
}

const VALID_LLM_CATEGORIES = new Set<PiiCategory>([
  "PERSON",
  "ADDRESS",
  "QUASI_ID",
]);

/**
 * Stage 2: Contextual Gemini AI PII detection for personal names, physical addresses,
 * and contextual quasi-identifiers missed by deterministic regex rules.
 *
 * Never logs raw text or PII. Gracefully returns [] if GEMINI_API_KEY is not configured.
 */
export async function detectContextualPiiWithGemini(
  pageText: string,
  existingSpans: DetectedSpan[]
): Promise<DetectedSpan[]> {
  const client = getGeminiClient();
  if (!client || !pageText.trim()) {
    return [];
  }

  try {
    const response = await client.models.generateContent({
      model: GEMINI_EXTRACTION_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "Identify all personal names (PERSON), physical street/mailing addresses (ADDRESS), and contextual quasi-identifiers such as employee IDs, medical record numbers, passport numbers, or account numbers (QUASI_ID) in the following document text.",
                "Return exact verbatim substrings as they appear in the text.",
                "Do NOT include generic document headings, company boilerplate, or already-redacted tokens.",
                "",
                "TEXT:",
                pageText.slice(0, 24000),
              ].join("\n"),
            },
          ],
        },
      ],
      config: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            entities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    enum: ["PERSON", "ADDRESS", "QUASI_ID"],
                  },
                  confidence: { type: Type.NUMBER },
                },
                required: ["text", "category", "confidence"],
              },
            },
          },
          required: ["entities"],
        },
      },
    });

    const rawJson = response.text;
    if (!rawJson) return [];

    const parsed = JSON.parse(rawJson) as { entities?: LlmPiiEntity[] };
    const entities = Array.isArray(parsed.entities) ? parsed.entities : [];

    const detected: DetectedSpan[] = [];
    for (const entity of entities) {
      if (!entity.text || entity.text.trim().length < 2) continue;
      const category: PiiCategory = VALID_LLM_CATEGORIES.has(entity.category)
        ? entity.category
        : "QUASI_ID";
      const confidence =
        typeof entity.confidence === "number"
          ? Math.max(0.5, Math.min(0.99, entity.confidence))
          : 0.85;

      // Locate all exact occurrences in pageText not already covered by regex spans
      let searchFrom = 0;
      while (searchFrom < pageText.length) {
        const idx = pageText.indexOf(entity.text, searchFrom);
        if (idx === -1) break;
        const end = idx + entity.text.length;
        const overlapsExisting = existingSpans.some(
          (s) => idx < s.endOffset && end > s.startOffset
        );
        if (!overlapsExisting) {
          detected.push({
            startOffset: idx,
            endOffset: end,
            category,
            confidence,
            source: "llm",
            rawValue: entity.text,
          });
        }
        searchFrom = end;
      }
    }

    return detected;
  } catch {
    // Fail safe: never crash the pipeline or log raw PII on LLM API errors
    return [];
  }
}
