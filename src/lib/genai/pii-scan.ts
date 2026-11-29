/**
 * Outbound screen for the question text. GenAI.mil is authorized for CUI and
 * for PII, including names, SSNs and DoD ID numbers. It is not authorized for
 * PHI. Heuristic, not a guarantee. It reads the user's text only, never the
 * Portal excerpts.
 *
 * Nothing is blocked outright. A health term asks the user once to confirm
 * the question holds no protected health information, then sends on the
 * second press. Questions about medical separation or health-record policy
 * are fine.
 */

export const PHI_RULE =
  "GenAI.mil is authorized for CUI and PII, including names, SSNs and DoD ID numbers. It is not authorized for PHI.";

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
        ". " +
        PHI_RULE +
        " Make sure it holds no protected health information, such as a person's diagnosis or treatment record. Press Ask again to send it.",
    };
  }
  return { blocked: false, warn: false, findings: [], message: "" };
}
