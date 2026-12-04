import type { PiiCategory } from "@/types/redaction";

export interface DetectedSpan {
  startOffset: number;
  endOffset: number;
  category: PiiCategory;
  confidence: number;
  source: "regex" | "llm";
  /** Ephemeral raw match kept in RAM only for bounding-box mapping & forensic byte scan, then discarded */
  rawValue: string;
}

interface RegexRule {
  category: PiiCategory;
  pattern: RegExp;
  validate?: (match: string) => boolean;
}

/**
 * Luhn checksum validation to reduce false positives on 13-19 digit credit card candidates.
 */
function passesLuhnCheck(digitsOnly: string): boolean {
  if (digitsOnly.length < 13 || digitsOnly.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(digitsOnly[i] ?? "0", 10);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

const REGEX_RULES: RegexRule[] = [
  {
    category: "EMAIL",
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: "SSN",
    pattern: /\b(?!000|666|9\d{2})\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b/g,
  },
  {
    category: "CREDIT_CARD",
    pattern: /\b(?:\d[ -]*?){13,19}\b/g,
    validate: (match: string) => {
      const digits = match.replace(/\D/g, "");
      return passesLuhnCheck(digits);
    },
  },
  {
    category: "PHONE",
    pattern:
      /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g,
  },
  {
    category: "IP_ADDRESS",
    pattern:
      /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
  },
  {
    category: "DATE",
    pattern:
      /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/gi,
  },
];

/**
 * Stage 1: Deterministic regex PII detection with exact character offsets (confidence: 1.0).
 */
export function detectRegexPii(text: string): DetectedSpan[] {
  const spans: DetectedSpan[] = [];

  for (const rule of REGEX_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const rawValue = match[0];
      if (!rawValue) continue;
      if (rule.validate && !rule.validate(rawValue)) continue;

      spans.push({
        startOffset: match.index,
        endOffset: match.index + rawValue.length,
        category: rule.category,
        confidence: 1.0,
        source: "regex",
        rawValue,
      });
    }
  }

  return spans;
}

/**
 * Maps a PII category to a uniform semantic replacement token (prevents length-based dictionary attacks).
 */
export function getSemanticToken(category: PiiCategory, index: number): string {
  switch (category) {
    case "PERSON":
      return `[PERSON_${index}]`;
    case "SSN":
    case "CREDIT_CARD":
    case "IP_ADDRESS":
      return "[ID_REDACTED]";
    case "EMAIL":
      return `[EMAIL_${index}]`;
    case "PHONE":
      return `[PHONE_${index}]`;
    case "ADDRESS":
      return `[ADDRESS_${index}]`;
    case "DATE":
      return "[DATE_REDACTED]";
    case "QUASI_ID":
    default:
      return "[REDACTED]";
  }
}

/**
 * Offset-Sorted Reverse Replacement:
 * Sorts confirmed spans in descending order of start offset (end to start)
 * and replaces them with uniform semantic tokens.
 */
export function applyReverseOffsetRedaction(
  text: string,
  spans: Array<DetectedSpan & { replacementToken: string }>
): string {
  const sorted = [...spans].sort((a, b) => b.startOffset - a.startOffset);
  let output = text;
  let lastReplacedStart = Infinity;

  for (const span of sorted) {
    if (span.endOffset > lastReplacedStart) {
      continue;
    }
    output =
      output.slice(0, span.startOffset) +
      span.replacementToken +
      output.slice(span.endOffset);
    lastReplacedStart = span.startOffset;
  }

  return output;
}
