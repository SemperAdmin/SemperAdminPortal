/**
 * Outbound screen for the question text. GenAI.mil is approved for CUI, not
 * PII or PHI (MARADMIN 018/26), so a question that looks like either never
 * leaves the page. Heuristic, not a guarantee: ported from the screen in the
 * Fitness Report Evaluator. It reads the user's text only, never the Portal
 * excerpts, which hold no personal data.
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
  findings: string[];
  message: string;
}

export function scanForSensitiveData(text: string): PiiScanResult {
  const findings: string[] = [];
  if (SSN.test(text)) findings.push("a possible SSN");
  if (EDIPI.test(text)) findings.push("a possible 10-digit ID (EDIPI)");
  const lower = text.toLowerCase();
  for (const kw of PHI_KEYWORDS) {
    if (lower.includes(kw)) findings.push(`the health term "${kw}"`);
  }
  if (findings.length === 0) return { blocked: false, findings, message: "" };
  return {
    blocked: true,
    findings,
    message:
      "Not sent. Your question contains " +
      findings.join(", ") +
      ". GenAI.mil is approved for CUI, not PII or PHI (MARADMIN 018/26). " +
      "Remove the personal detail and ask about the rule instead.",
  };
}
