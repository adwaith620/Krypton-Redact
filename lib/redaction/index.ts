import { KryptonRedactionStrategy } from "@/lib/redaction/kryptonStrategy";
import type { RedactionStrategy } from "@/types/redaction";

const activeStrategy: RedactionStrategy = new KryptonRedactionStrategy();

export function getRedactionStrategy(): RedactionStrategy {
  return activeStrategy;
}

export function getActiveRedactionStrategy(): RedactionStrategy {
  return activeStrategy;
}
