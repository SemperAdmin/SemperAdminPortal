/**
 * Pre-send screen, matching SemperScribe's GunnyBot (src/lib/gunnybot/redaction.ts
 * and security-utils.ts). Scope is deliberately narrow: high-confidence
 * structured identifiers only, meaning an SSN (separated, or nine bare digits)
 * and a 10-digit EDIPI. A finding does not block. The user acknowledges it and
 * chooses: edit the text, or press Ask again to send anyway.
 *
 * No health-keyword check. SemperScribe dropped it because bare substrings
 * (Branch Health Clinic, medical readiness, hospitality) tripped constantly.
 * It reads the user's text only, never the Portal excerpts.
 */

export const DATA_RULE =
  "GenAI.mil is authorized for CUI and PII, including names, SSNs and DoD ID numbers. It is not authorized for PHI.";

const SSN = /\b\d{3}[-\s]\d{2}[-\s]\d{4}\b/;
// Nine digits with no digit on either side, so a 10-digit EDIPI or a longer
// number never trips it. Lower confidence, reported under its own label.
const SSN_UNSEPARATED = /(?<!\d)\d{9}(?!\d)/;
const EDIPI = /\b\d{10}\b/;

export interface PiiScanResult {
  /** Always false. Findings ask, never block. Kept so callers need no change. */
  blocked: boolean;
  /** True when the user must acknowledge before the text is sent. */
  warn: boolean;
  findings: string[];
  message: string;
}

export function scanForSensitiveData(text: string): PiiScanResult {
  const findings: string[] = [];
  if (SSN.test(text)) findings.push("Possible SSN detected");
  if (SSN_UNSEPARATED.test(text)) findings.push("Possible SSN (nine digits, unseparated)");
  if (EDIPI.test(text)) findings.push("Possible EDIPI detected");
  if (findings.length === 0) return { blocked: false, warn: false, findings, message: "" };
  return {
    blocked: false,
    warn: true,
    findings,
    message:
      "Sensitive identifier detected: " +
      findings.join(", ") +
      ". Sending it transmits it out of your browser to GenAI.mil under your key. You are responsible for what you submit. " +
      "This check looks only for SSN and EDIPI patterns and does not certify the text is free of CUI, PII, PHI or classified material. " +
      "Edit the text, or press Ask again to send anyway.",
  };
}
