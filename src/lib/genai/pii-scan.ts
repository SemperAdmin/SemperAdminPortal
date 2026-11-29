/**
 * Outbound screen for the question text. GenAI.mil is approved for CUI, not
 * PII or PHI (MARADMIN 018/26). Heuristic, not a guarantee: ported from the
 * screen in the Fitness Report Evaluator. It reads the user's text only, never
 * the Portal excerpts, which hold no personal data.
 *
 * Two outcomes:
 * - blocked: a number shaped like an SSN or a 10-digit EDIPI. Never sent.
 * - warn: a health term. Portal questions about medical separation or health
 *   records are policy questions, so the page asks the user to confirm the
 *   question names no person before sending.
 */

const SSN = /\b\d{3}-?\d{2}-?\d{4}\b/;
const EDIPI = /\b\d{10}\b/;
export const PHI_KEYWORDS = [
  "medical",
  "health",
  "diagnosis",
  "prognosis",
  "treatment",
  "clinic",
  "hospital",
  "patient",
  "medication",
  "prescription",
  "surgery",
] as const;

export interface PiiScanResult {
  blocked: boolean;
  warn: boolean;
  findings: string[];
  message: string;
}

export function scanForSensitiveData(text: string): PiiScanResult {
  const ids: string[] = [];
  if (SSN.test(text)) ids.push("a possible SSN");
  if (EDIPI.test(text)) ids.push("a possible 10-digit ID (EDIPI)");
  if (ids.length > 0) {
    return {
      blocked: true,
      warn: false,
      findings: ids,
      message:
        "Not sent. Your question contains " +
        ids.join(", ") +
        ". GenAI.mil is approved for CUI, not PII or PHI (MARADMIN 018/26). " +
        "Remove the personal detail and ask about the rule instead.",
    };
  }
  const lower = text.toLowerCase();
  const terms = PHI_KEYWORDS.filter((kw) => lower.includes(kw)).map((kw) => `the health term "${kw}"`);
  if (terms.length > 0) {
    return {
      blocked: false,
      warn: true,
      findings: terms,
      message:
        "Your question contains " +
        terms.join(", ") +
        ". Ask about the rule, not a person. GenAI.mil is approved for CUI, not PII or PHI " +
        "(MARADMIN 018/26). Press Ask again to send it.",
    };
  }
  return { blocked: false, warn: false, findings: [], message: "" };
}
